package com.payplate.restaurantservice.controller;

import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payplate.restaurantservice.dto.RestaurantDtos.InternalSessionInfo;
import com.payplate.restaurantservice.service.QrSessionService;

@RestController
@RequestMapping("/internal/v1/sessions")
public class InternalSessionController {

    private final QrSessionService qrService;

    public InternalSessionController(QrSessionService qrService) {
        this.qrService = qrService;
    }

    @GetMapping("/{sessionId}")
    public InternalSessionInfo getSession(@PathVariable UUID sessionId) {
        return qrService.getInternalSession(sessionId);
    }

    @PostMapping("/{sessionId}/bill-requested")
    public ResponseEntity<Void> markBillRequested(@PathVariable UUID sessionId) {
        qrService.markBillRequested(sessionId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{sessionId}/paid")
    public ResponseEntity<Void> markPaid(@PathVariable UUID sessionId) {
        qrService.closeSessionOnPaid(sessionId);
        return ResponseEntity.noContent().build();
    }
}
