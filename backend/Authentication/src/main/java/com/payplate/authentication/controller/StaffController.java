package com.payplate.authentication.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payplate.authentication.dto.AuthDtos.CreateStaffRequest;
import com.payplate.authentication.dto.AuthDtos.ResetPasswordRequest;
import com.payplate.authentication.dto.AuthDtos.UpdateStatusRequest;
import com.payplate.authentication.dto.AuthDtos.UserView;
import com.payplate.authentication.security.AuthPrincipal;
import com.payplate.authentication.service.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/staff")
public class StaffController {

    private final UserService userService;

    public StaffController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<UserView> list(Authentication auth) {
        AuthPrincipal principal = (AuthPrincipal) auth.getPrincipal();
        return userService.listStaff(principal.restaurantId());
    }

    @PostMapping
    public ResponseEntity<UserView> create(Authentication auth, @Valid @RequestBody CreateStaffRequest req) {
        AuthPrincipal principal = (AuthPrincipal) auth.getPrincipal();
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createStaff(principal.restaurantId(), req));
    }

    @PatchMapping("/{id}/status")
    public UserView updateStatus(
            Authentication auth,
            @PathVariable UUID id,
            @RequestBody UpdateStatusRequest req) {
        AuthPrincipal principal = (AuthPrincipal) auth.getPrincipal();
        return userService.setStaffActive(principal.restaurantId(), id, req.active());
    }

    @PatchMapping("/{id}/reset-password")
    public ResponseEntity<Void> resetPassword(
            Authentication auth,
            @PathVariable UUID id,
            @Valid @RequestBody ResetPasswordRequest req) {
        AuthPrincipal principal = (AuthPrincipal) auth.getPrincipal();
        userService.resetStaffPassword(principal.restaurantId(), id, req.newPassword());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(Authentication auth, @PathVariable UUID id) {
        AuthPrincipal principal = (AuthPrincipal) auth.getPrincipal();
        userService.deleteStaff(principal.restaurantId(), id);
        return ResponseEntity.noContent().build();
    }
}
