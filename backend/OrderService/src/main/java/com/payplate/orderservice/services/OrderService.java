package com.payplate.orderservice.services;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payplate.orderservice.dto.OrderDtos.KotView;
import com.payplate.orderservice.dto.OrderDtos.PlaceKotItemRequest;
import com.payplate.orderservice.dto.OrderDtos.PlaceKotRequest;
import com.payplate.orderservice.dto.OrderDtos.ResolvedMenuItem;
import com.payplate.orderservice.dto.OrderDtos.SessionBillingSummary;
import com.payplate.orderservice.dto.OrderDtos.SessionInfo;
import com.payplate.orderservice.dto.OrderDtos.SessionKotsResponse;
import com.payplate.orderservice.entities.Kot;
import com.payplate.orderservice.entities.KotItem;
import com.payplate.orderservice.entities.KotStatus;
import com.payplate.orderservice.repositories.KotRepository;
import com.payplate.orderservice.services.ServiceClients.MenuLookupClient;
import com.payplate.orderservice.services.ServiceClients.SessionLookupClient;

@Service
public class OrderService {

    private static final Map<KotStatus, Integer> RANK = Map.of(
            KotStatus.PENDING, 1,
            KotStatus.IN_PREPARATION, 2,
            KotStatus.READY, 3,
            KotStatus.DELIVERED, 4,
            KotStatus.VOIDED, 99);

    private final KotRepository kotRepo;
    private final MenuLookupClient menuClient;
    private final SessionLookupClient sessionClient;
    private final KotSseHub sseHub;

    public OrderService(
            KotRepository kotRepo,
            MenuLookupClient menuClient,
            SessionLookupClient sessionClient,
            KotSseHub sseHub) {
        this.kotRepo = kotRepo;
        this.menuClient = menuClient;
        this.sessionClient = sessionClient;
        this.sseHub = sseHub;
    }

    @Transactional
    public KotView placeKot(
            UUID restaurantId,
            String actorRole,
            UUID actorSubjectId,
            UUID tokenSessionId,
            String idempotencyKey,
            PlaceKotRequest req) {

        UUID targetSessionId = "GUEST_TABLE".equals(actorRole) ? tokenSessionId : req.tableSessionId();
        if (targetSessionId == null) {
            throw new IllegalArgumentException("tableSessionId is required");
        }

        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            var existing = kotRepo.findByRestaurantIdAndIdempotencyKey(restaurantId, idempotencyKey.trim());
            if (existing.isPresent()) {
                return KotView.from(existing.get(), null);
            }
        }

        SessionInfo session = sessionClient.getSession(targetSessionId);
        if (!restaurantId.equals(session.restaurantId())) {
            throw new SecurityException("Session does not belong to this restaurant");
        }
        if (!"ACTIVE".equals(session.status())) {
            throw new IllegalStateException("Ordering is closed because bill has been requested or paid");
        }

        List<UUID> itemIds = req.items().stream().map(PlaceKotItemRequest::menuItemId).distinct().toList();
        Map<UUID, ResolvedMenuItem> resolved = menuClient.resolveItems(restaurantId, itemIds).stream()
                .collect(Collectors.toMap(ResolvedMenuItem::id, Function.identity()));

        Kot kot = new Kot();
        kot.setRestaurantId(restaurantId);
        kot.setTableSessionId(targetSessionId);
        kot.setTableId(session.tableId());
        kot.setTableCodeSnapshot(session.tableCode());
        kot.setKotNumber(kotRepo.countByTableSessionId(targetSessionId) + 1);
        kot.setPlacedByRole(actorRole);
        kot.setPlacedByUserId("GUEST_TABLE".equals(actorRole) ? null : actorSubjectId);
        kot.setStatus(KotStatus.PENDING);
        kot.setIdempotencyKey(idempotencyKey != null && !idempotencyKey.isBlank() ? idempotencyKey.trim() : null);

        BigDecimal subtotal = BigDecimal.ZERO;
        for (PlaceKotItemRequest itemReq : req.items()) {
            ResolvedMenuItem menu = resolved.get(itemReq.menuItemId());
            if (menu == null) {
                throw new IllegalArgumentException("Menu item not found: " + itemReq.menuItemId());
            }
            BigDecimal lineTotal = menu.price()
                    .multiply(BigDecimal.valueOf(itemReq.quantity()))
                    .setScale(2, RoundingMode.HALF_UP);

            KotItem ki = new KotItem();
            ki.setKot(kot);
            ki.setMenuItemId(menu.id());
            ki.setMenuNameSnapshot(menu.name());
            ki.setKitchenStationId(menu.kitchenStationId());
            ki.setUnitPriceSnapshot(menu.price());
            ki.setQuantity(itemReq.quantity());
            ki.setLineTotal(lineTotal);
            ki.setNotes(itemReq.notes() != null ? itemReq.notes().trim() : null);
            kot.getItems().add(ki);
            subtotal = subtotal.add(lineTotal);
        }

        kot.setSubtotalAmount(subtotal.setScale(2, RoundingMode.HALF_UP));
        Kot saved = kotRepo.save(kot);
        sseHub.publish(restaurantId, targetSessionId, saved.getId(), saved.getStatus().name());
        return KotView.from(saved, null);
    }

    @Transactional(readOnly = true)
    public SessionKotsResponse getSessionKots(UUID restaurantId, UUID sessionId, String actorRole, UUID tokenSessionId) {
        if ("GUEST_TABLE".equals(actorRole) && !sessionId.equals(tokenSessionId)) {
            throw new SecurityException("Cannot view another table's orders");
        }
        List<Kot> kots = kotRepo.findByRestaurantIdAndTableSessionIdOrderByKotNumberAsc(restaurantId, sessionId);
        BigDecimal runningSubtotal = kots.stream()
                .filter(k -> k.getStatus() != KotStatus.VOIDED)
                .map(Kot::getSubtotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new SessionKotsResponse(sessionId, runningSubtotal, kots.stream().map(k -> KotView.from(k, null)).toList());
    }

    @Transactional(readOnly = true)
    public List<KotView> getKitchenKots(UUID restaurantId, UUID stationFilter) {
        return kotRepo.findByRestaurantIdOrderByCreatedAtDesc(restaurantId).stream()
                .map(k -> KotView.from(k, stationFilter))
                .filter(k -> !k.items().isEmpty())
                .toList();
    }

    @Transactional
    public KotView updateKotStatus(UUID restaurantId, UUID kotId, String actorRole, KotStatus target, String reason) {
        Kot kot = kotRepo.findById(kotId)
                .orElseThrow(() -> new IllegalArgumentException("KOT not found"));
        if (!restaurantId.equals(kot.getRestaurantId())) {
            throw new SecurityException("Access denied");
        }
        if (kot.getStatus() == KotStatus.VOIDED || kot.getStatus() == KotStatus.DELIVERED) {
            throw new IllegalStateException("KOT is already " + kot.getStatus());
        }

        if (target == KotStatus.VOIDED) {
            if (!"COUNTER_MANAGER".equals(actorRole)) {
                throw new SecurityException("Only Counter Manager can void a KOT");
            }
            kot.setVoidReason(reason != null && !reason.isBlank() ? reason.trim() : "Voided by manager");
        } else {
            if ((target == KotStatus.IN_PREPARATION || target == KotStatus.READY)
                    && !("KOT_KITCHEN".equals(actorRole) || "COUNTER_MANAGER".equals(actorRole))) {
                throw new SecurityException("Only Kitchen or Manager can update preparation status");
            }
            if (target == KotStatus.DELIVERED
                    && !("WAITER".equals(actorRole) || "COUNTER_MANAGER".equals(actorRole))) {
                throw new SecurityException("Only Waiter or Manager can mark KOT delivered");
            }
            if (RANK.get(target) < RANK.get(kot.getStatus())) {
                throw new IllegalStateException("Cannot transition KOT backwards");
            }
        }

        kot.setStatus(target);
        Kot saved = kotRepo.save(kot);
        sseHub.publish(restaurantId, saved.getTableSessionId(), saved.getId(), saved.getStatus().name());
        return KotView.from(saved, null);
    }

    @Transactional(readOnly = true)
    public SessionBillingSummary getSessionSummary(UUID restaurantId, UUID sessionId) {
        List<Kot> active = kotRepo.findByRestaurantIdAndTableSessionIdOrderByKotNumberAsc(restaurantId, sessionId).stream()
                .filter(k -> k.getStatus() != KotStatus.VOIDED)
                .toList();
        if (active.isEmpty()) {
            throw new IllegalStateException("No orders have been placed in this session yet");
        }
        BigDecimal subtotal = active.stream().map(Kot::getSubtotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        boolean hasCooking = active.stream()
                .anyMatch(k -> k.getStatus() == KotStatus.PENDING || k.getStatus() == KotStatus.IN_PREPARATION);
        Kot first = active.get(0);
        return new SessionBillingSummary(
                sessionId, restaurantId, first.getTableId(), first.getTableCodeSnapshot(),
                subtotal.setScale(2, RoundingMode.HALF_UP), active.size(), hasCooking);
    }
}
