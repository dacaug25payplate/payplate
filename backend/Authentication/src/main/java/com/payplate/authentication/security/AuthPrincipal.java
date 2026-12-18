package com.payplate.authentication.security;

import java.util.UUID;

import com.payplate.authentication.Entity.RoleType;

public record AuthPrincipal(
    UUID userId,
    String username,
    RoleType role,
    UUID restaurantId,
    UUID kitchenStationId
) {}
