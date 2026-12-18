package com.payplate.authentication.dto;

import java.time.Instant;
import java.util.UUID;

import com.payplate.authentication.Entity.RoleType;
import com.payplate.authentication.Entity.User;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(
        @NotBlank String username,
        @NotBlank String password
    ) {}

    public record UserView(
        UUID id,
        UUID restaurantId,
        UUID kitchenStationId,
        String username,
        String fullName,
        String mobileNo,
        RoleType role,
        boolean active,
        Instant createdAt
    ) {
        public static UserView from(User u) {
            return new UserView(
                u.getId(), u.getRestaurantId(), u.getKitchenStationId(),
                u.getUsername(), u.getFullName(), u.getMobileNo(),
                u.getRole(), u.isActive(), u.getCreatedAt()
            );
        }
    }

    public record LoginResponse(String token, UserView user) {}

    public record CreateStaffRequest(
        @NotBlank @Size(min = 3, max = 80) String username,
        @NotBlank @Size(min = 2, max = 120) String fullName,
        @NotBlank @Size(min = 6, max = 72) String password,
        String mobileNo,
        @NotNull RoleType role,
        UUID kitchenStationId
    ) {}

    public record CreateRestaurantAdminRequest(
        @NotNull UUID restaurantId,
        @NotBlank @Size(min = 3, max = 80) String username,
        @NotBlank @Size(min = 2, max = 120) String fullName,
        @NotBlank @Size(min = 6, max = 72) String password,
        String mobileNo
    ) {}

    public record UpdateStatusRequest(boolean active) {}

    public record ResetPasswordRequest(@NotBlank @Size(min = 6, max = 72) String newPassword) {}

    public record ChangePasswordRequest(
        @NotBlank String currentPassword,
        @NotBlank @Size(min = 6, max = 72) String newPassword
    ) {}
}
