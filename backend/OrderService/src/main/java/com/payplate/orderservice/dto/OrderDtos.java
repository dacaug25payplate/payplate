package com.payplate.orderservice.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.payplate.orderservice.entities.Kot;
import com.payplate.orderservice.entities.KotItem;
import com.payplate.orderservice.entities.KotStatus;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public final class OrderDtos {
    private OrderDtos() {}

    public record PlaceKotItemRequest(
        @NotNull UUID menuItemId,
        @Min(1) int quantity,
        String notes
    ) {}

    public record PlaceKotRequest(
        UUID tableSessionId,
        @NotEmpty @Valid List<PlaceKotItemRequest> items
    ) {}

    public record UpdateKotStatusRequest(
        @NotNull KotStatus status,
        String reason
    ) {}

    public record KotItemView(
        UUID id,
        UUID menuItemId,
        String menuName,
        UUID kitchenStationId,
        BigDecimal unitPrice,
        int quantity,
        BigDecimal lineTotal,
        String notes
    ) {
        public static KotItemView from(KotItem i) {
            return new KotItemView(
                i.getId(), i.getMenuItemId(), i.getMenuNameSnapshot(),
                i.getKitchenStationId(), i.getUnitPriceSnapshot(),
                i.getQuantity(), i.getLineTotal(), i.getNotes()
            );
        }
    }

    public record KotView(
        UUID id,
        UUID restaurantId,
        UUID tableSessionId,
        UUID tableId,
        String tableCode,
        int kotNumber,
        String placedByRole,
        KotStatus status,
        BigDecimal subtotalAmount,
        String voidReason,
        Instant createdAt,
        List<KotItemView> items
    ) {
        public static KotView from(Kot k, UUID stationFilter) {
            var filteredItems = k.getItems().stream()
                    .filter(i -> stationFilter == null || stationFilter.equals(i.getKitchenStationId()))
                    .map(KotItemView::from)
                    .toList();
            return new KotView(
                k.getId(), k.getRestaurantId(), k.getTableSessionId(), k.getTableId(),
                k.getTableCodeSnapshot(), k.getKotNumber(), k.getPlacedByRole(),
                k.getStatus(), k.getSubtotalAmount(), k.getVoidReason(), k.getCreatedAt(), filteredItems
            );
        }
    }

    public record SessionKotsResponse(
        UUID tableSessionId,
        BigDecimal runningSubtotal,
        List<KotView> kots
    ) {}

    public record SessionBillingSummary(
        UUID tableSessionId,
        UUID restaurantId,
        UUID tableId,
        String tableCode,
        BigDecimal subtotalAmount,
        int activeKotCount,
        boolean hasCookingKots
    ) {}

    public record ResolvedMenuItem(UUID id, String name, BigDecimal price, UUID kitchenStationId) {}
    public record SessionInfo(UUID id, UUID restaurantId, UUID tableId, String tableCode, String status) {}
}
