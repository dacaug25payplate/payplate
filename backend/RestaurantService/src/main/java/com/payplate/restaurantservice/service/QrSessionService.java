package com.payplate.restaurantservice.service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payplate.restaurantservice.dto.RestaurantDtos.InternalSessionInfo;
import com.payplate.restaurantservice.dto.RestaurantDtos.QrEntryResponse;
import com.payplate.restaurantservice.dto.RestaurantDtos.RestaurantView;
import com.payplate.restaurantservice.dto.RestaurantDtos.SessionView;
import com.payplate.restaurantservice.dto.RestaurantDtos.TableBoardResponse;
import com.payplate.restaurantservice.dto.RestaurantDtos.TableView;
import com.payplate.restaurantservice.entity.DiningTable;
import com.payplate.restaurantservice.entity.Restaurant;
import com.payplate.restaurantservice.entity.RestaurantStatus;
import com.payplate.restaurantservice.entity.SessionStatus;
import com.payplate.restaurantservice.entity.TableSession;
import com.payplate.restaurantservice.entity.TableStatus;
import com.payplate.restaurantservice.repository.DiningTableRepository;
import com.payplate.restaurantservice.repository.RestaurantRepository;
import com.payplate.restaurantservice.repository.TableSessionRepository;
import com.payplate.restaurantservice.security.GuestJwtService;

@Service
public class QrSessionService {

    private static final List<SessionStatus> OPEN_STATUSES = List.of(SessionStatus.ACTIVE, SessionStatus.BILL_REQUESTED);
    private static final SecureRandom RNG = new SecureRandom();

    private final DiningTableRepository tableRepo;
    private final RestaurantRepository restaurantRepo;
    private final TableSessionRepository sessionRepo;
    private final RestaurantManagementService managementService;
    private final GuestJwtService guestJwtService;

    public QrSessionService(
            DiningTableRepository tableRepo,
            RestaurantRepository restaurantRepo,
            TableSessionRepository sessionRepo,
            RestaurantManagementService managementService,
            GuestJwtService guestJwtService) {
        this.tableRepo = tableRepo;
        this.restaurantRepo = restaurantRepo;
        this.sessionRepo = sessionRepo;
        this.managementService = managementService;
        this.guestJwtService = guestJwtService;
    }

    @Transactional
    public QrEntryResponse enterByQr(String qrToken) {
        DiningTable table = tableRepo.findByQrToken(qrToken)
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired QR code"));
        Restaurant restaurant = restaurantRepo.findById(table.getRestaurantId())
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        if (restaurant.getStatus() != RestaurantStatus.ACTIVE) {
            throw new IllegalStateException("This restaurant is currently unavailable");
        }
        if (table.getStatus() == TableStatus.OUT_OF_SERVICE) {
            throw new IllegalStateException("This table is currently out of service");
        }

        // Lock table row to prevent duplicate sessions on concurrent QR scans
        table = tableRepo.findByIdForUpdate(table.getId()).orElseThrow();
        TableSession session = sessionRepo
                .findFirstByTableIdAndStatusInOrderByOpenedAtDesc(table.getId(), OPEN_STATUSES)
                .orElse(null);

        if (session == null && restaurant.isRequireWaiterToOpenTable()) {
            return new QrEntryResponse(
                    null, true, RestaurantView.from(restaurant), TableView.from(table, null), null);
        }

        if (session == null) {
            session = createSession(table, "GUEST");
        }

        String token = guestJwtService.generateGuestTableToken(session);
        return new QrEntryResponse(
                token,
                false,
                RestaurantView.from(restaurant),
                TableView.from(table, session),
                SessionView.from(session));
    }

    public TableBoardResponse getTableBoard(UUID restaurantId) {
        return new TableBoardResponse(
                managementService.getRestaurant(restaurantId),
                managementService.listZones(restaurantId),
                managementService.listTablesWithSessions(restaurantId));
    }

    @Transactional
    public SessionView openTableByStaff(UUID restaurantId, UUID tableId) {
        DiningTable table = tableRepo.findByIdForUpdate(tableId)
                .orElseThrow(() -> new IllegalArgumentException("Table not found"));
        if (!restaurantId.equals(table.getRestaurantId())) {
            throw new SecurityException("Access denied");
        }
        TableSession existing = sessionRepo
                .findFirstByTableIdAndStatusInOrderByOpenedAtDesc(table.getId(), OPEN_STATUSES)
                .orElse(null);
        if (existing != null) {
            return SessionView.from(existing);
        }
        return SessionView.from(createSession(table, "WAITER"));
    }

    @Transactional
    public TableView markTableAvailable(UUID restaurantId, UUID tableId) {
        DiningTable table = tableRepo.findByIdForUpdate(tableId)
                .orElseThrow(() -> new IllegalArgumentException("Table not found"));
        if (!restaurantId.equals(table.getRestaurantId())) {
            throw new SecurityException("Access denied");
        }
        boolean hasOpen = sessionRepo
                .findFirstByTableIdAndStatusInOrderByOpenedAtDesc(table.getId(), OPEN_STATUSES)
                .isPresent();
        if (hasOpen) {
            throw new IllegalStateException("Cannot clear table while dining session is open");
        }
        table.setStatus(TableStatus.AVAILABLE);
        return TableView.from(tableRepo.save(table), null);
    }

    public InternalSessionInfo getInternalSession(UUID sessionId) {
        TableSession session = sessionRepo.findById(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Table session not found"));
        Restaurant restaurant = restaurantRepo.findById(session.getRestaurantId())
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        return new InternalSessionInfo(
                session.getId(),
                session.getRestaurantId(),
                session.getTableId(),
                session.getTableCodeSnapshot(),
                session.getSessionCode(),
                session.getStatus(),
                restaurant.getTaxRate(),
                restaurant.getCurrencyCode());
    }

    @Transactional
    public void markBillRequested(UUID sessionId) {
        TableSession session = sessionRepo.findById(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Table session not found"));
        if (session.getStatus() == SessionStatus.CLOSED) {
            throw new IllegalStateException("Session is already closed");
        }
        session.setStatus(SessionStatus.BILL_REQUESTED);
        sessionRepo.save(session);

        tableRepo.findByIdForUpdate(session.getTableId()).ifPresent(table -> {
            table.setStatus(TableStatus.BILL_REQUESTED);
            tableRepo.save(table);
        });
    }

    @Transactional
    public void closeSessionOnPaid(UUID sessionId) {
        TableSession session = sessionRepo.findById(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Table session not found"));
        if (session.getStatus() == SessionStatus.CLOSED) {
            return;
        }
        session.setStatus(SessionStatus.CLOSED);
        session.setClosedAt(Instant.now());
        sessionRepo.save(session);

        Restaurant restaurant = restaurantRepo.findById(session.getRestaurantId()).orElse(null);
        boolean autoRelease = restaurant == null || restaurant.isAutoReleaseTableOnPay();

        tableRepo.findByIdForUpdate(session.getTableId()).ifPresent(table -> {
            table.setStatus(autoRelease ? TableStatus.AVAILABLE : TableStatus.CLEANING);
            tableRepo.save(table);
        });
    }

    private TableSession createSession(DiningTable table, String openedBy) {
        TableSession session = new TableSession();
        session.setRestaurantId(table.getRestaurantId());
        session.setTableId(table.getId());
        session.setTableCodeSnapshot(table.getTableCode());
        session.setSessionCode("S-" + (1000 + RNG.nextInt(9000)));
        session.setStatus(SessionStatus.ACTIVE);
        session.setOpenedBy(openedBy);
        session = sessionRepo.save(session);

        table.setStatus(TableStatus.OCCUPIED);
        tableRepo.save(table);
        return session;
    }
}
