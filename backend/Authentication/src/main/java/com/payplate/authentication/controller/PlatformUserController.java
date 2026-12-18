package com.payplate.authentication.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.payplate.authentication.dto.AuthDtos.CreateRestaurantAdminRequest;
import com.payplate.authentication.dto.AuthDtos.ResetPasswordRequest;
import com.payplate.authentication.dto.AuthDtos.UserView;
import com.payplate.authentication.service.UserService;

import jakarta.validation.Valid;

@RestController
public class PlatformUserController {

    private final UserService userService;

    public PlatformUserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/internal/v1/users/restaurant-admin")
    public ResponseEntity<UserView> createRestaurantAdmin(@Valid @RequestBody CreateRestaurantAdminRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createRestaurantAdmin(req));
    }

    @DeleteMapping("/internal/v1/users/restaurant/{restaurantId}")
    public ResponseEntity<Void> deleteByRestaurant(@PathVariable UUID restaurantId) {
        userService.deleteByRestaurantId(restaurantId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/v1/platform/users/restaurant/{restaurantId}/managers")
    public List<UserView> listManagers(@PathVariable UUID restaurantId) {
        return userService.listRestaurantManagers(restaurantId);
    }

    @PatchMapping("/api/v1/platform/users/{id}/reset-password")
    public ResponseEntity<Void> resetManagerPassword(
            @PathVariable UUID id,
            @Valid @RequestBody ResetPasswordRequest req) {
        userService.resetUserPasswordAsSystemAdmin(id, req.newPassword());
        return ResponseEntity.noContent().build();
    }
}
