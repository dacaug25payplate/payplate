package com.payplate.authentication.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payplate.authentication.dto.AuthDtos.ChangePasswordRequest;
import com.payplate.authentication.dto.AuthDtos.LoginRequest;
import com.payplate.authentication.dto.AuthDtos.LoginResponse;
import com.payplate.authentication.dto.AuthDtos.UserView;
import com.payplate.authentication.security.AuthPrincipal;
import com.payplate.authentication.security.JwtService;
import com.payplate.authentication.security.TokenRevocationStore;
import com.payplate.authentication.service.UserService;

import io.jsonwebtoken.Claims;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final UserService userService;
    private final JwtService jwtService;
    private final TokenRevocationStore revocationStore;

    public AuthController(UserService userService, JwtService jwtService, TokenRevocationStore revocationStore) {
        this.userService = userService;
        this.jwtService = jwtService;
        this.revocationStore = revocationStore;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest req) {
        return ResponseEntity.ok(userService.login(req.username(), req.password()));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestHeader(value = "Authorization", required = false) String header) {
        if (header != null && header.startsWith("Bearer ")) {
            try {
                Claims claims = jwtService.parseAuthToken(header.substring(7));
                revocationStore.revoke(claims.getId(), claims.getExpiration().toInstant());
            } catch (Exception ignored) {
            }
        }
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<UserView> me(Authentication authentication) {
        AuthPrincipal principal = (AuthPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(userService.getProfile(principal.userId()));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest req) {
        AuthPrincipal principal = (AuthPrincipal) authentication.getPrincipal();
        userService.changePassword(principal.userId(), req.currentPassword(), req.newPassword());
        return ResponseEntity.noContent().build();
    }
}
