package com.payplate.restaurantservice.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.payplate.restaurantservice.entity.DiningTable;
import com.payplate.restaurantservice.entity.DiningZone;
import com.payplate.restaurantservice.entity.KitchenStation;
import com.payplate.restaurantservice.entity.Restaurant;
import com.payplate.restaurantservice.entity.RestaurantStatus;
import com.payplate.restaurantservice.entity.SessionStatus;
import com.payplate.restaurantservice.entity.TableSession;
import com.payplate.restaurantservice.entity.TableStatus;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class RestaurantDtos {
    private RestaurantDtos() {}

    public record OnboardRestaurantRequest(
        @NotBlank @Size(min = 2, max = 140) String name,
        @NotBlank @Size(min = 3, max = 50) String slug,
        String address,
        String phone,
        String currencyCode,
        @DecimalMin("0.00") @DecimalMax("50.00") BigDecimal taxRate,
        String timezone,
        @NotBlank @Size(min = 3, max = 80) String adminUsername,
        @NotBlank @Size(min = 2, max = 120) String adminFullName,
        @NotBlank @Size(min = 6, max = 72) String adminPassword,
        String adminMobileNo
    ) {}

    public record UpdateRestaurantSettingsRequest(
        @NotBlank @Size(min = 2, max = 140) String name,
        String address,
        String phone,
        @NotBlank @Size(min = 3, max = 3) String currencyCode,
        @NotNull @DecimalMin("0.00") @DecimalMax("50.00") BigDecimal taxRate,
        @NotBlank String timezone,
        boolean autoReleaseTableOnPay,
        boolean requireWaiterToOpenTable
    ) {}

    public record UpdateRestaurantStatusRequest(@NotNull RestaurantStatus status) {}

    public record RestaurantView(
        UUID id,
        String name,
        String slug,
        String address,
        String phone,
        String currencyCode,
        BigDecimal taxRate,
        String timezone,
        boolean autoReleaseTableOnPay,
        boolean requireWaiterToOpenTable,
        RestaurantStatus status,
        Instant createdAt
    ) {
        public static RestaurantView from(Restaurant r) {
            return new RestaurantView(
                r.getId(), r.getName(), r.getSlug(), r.getAddress(), r.getPhone(),
                r.getCurrencyCode(), r.getTaxRate(), r.getTimezone(),
                r.isAutoReleaseTableOnPay(), r.isRequireWaiterToOpenTable(),
                r.getStatus(), r.getCreatedAt()
            );
        }
    }

    public record OnboardRestaurantResponse(RestaurantView restaurant, String adminUsername) {}

    public record CreateStationRequest(@NotBlank @Size(min = 2, max = 80) String name) {}

    public record StationView(UUID id, String name, boolean active) {
        public static StationView from(KitchenStation s) {
            return new StationView(s.getId(), s.getName(), s.isActive());
        }
    }

    public record CreateZoneRequest(@NotBlank @Size(min = 2, max = 80) String name, int sortOrder) {}

    public record ZoneView(UUID id, String name, int sortOrder) {
        public static ZoneView from(DiningZone z) {
            return new ZoneView(z.getId(), z.getName(), z.getSortOrder());
        }
    }

    public record UpsertTableRequest(
        @NotNull UUID zoneId,
        @NotBlank @Size(min = 1, max = 24) String tableCode,
        @Min(1) @Max(30) int capacity,
        int posX,
        int posY,
        String shape
    ) {}

    public record TableLayoutUpdate(UUID id, int posX, int posY, String shape) {}

    public record TableView(
        UUID id,
        UUID zoneId,
        String tableCode,
        int capacity,
        String qrToken,
        TableStatus status,
        int posX,
        int posY,
        String shape,
        SessionView activeSession
    ) {
        public static TableView from(DiningTable t, TableSession session) {
            return new TableView(
                t.getId(), t.getZoneId(), t.getTableCode(), t.getCapacity(),
                t.getQrToken(), t.getStatus(), t.getPosX(), t.getPosY(), t.getShape(),
                session != null ? SessionView.from(session) : null
            );
        }
    }

    public record SessionView(
        UUID id,
        UUID restaurantId,
        UUID tableId,
        String tableCode,
        String sessionCode,
        SessionStatus status,
        String openedBy,
        Instant openedAt
    ) {
        public static SessionView from(TableSession s) {
            return new SessionView(
                s.getId(), s.getRestaurantId(), s.getTableId(),
                s.getTableCodeSnapshot(), s.getSessionCode(),
                s.getStatus(), s.getOpenedBy(), s.getOpenedAt()
            );
        }
    }

    public record QrEntryResponse(
        String guestToken,
        boolean browseOnly,
        RestaurantView restaurant,
        TableView table,
        SessionView session
    ) {}

    public record TableBoardResponse(
        RestaurantView restaurant,
        List<ZoneView> zones,
        List<TableView> tables
    ) {}

    public record InternalSessionInfo(
        UUID id,
        UUID restaurantId,
        UUID tableId,
        String tableCode,
        String sessionCode,
        SessionStatus status,
        BigDecimal taxRate,
        String currencyCode
    ) {}
}
