package com.payplate.orderservice.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.payplate.orderservice.dto.OrderDtos.KotView;
import com.payplate.orderservice.dto.OrderDtos.PlaceKotRequest;
import com.payplate.orderservice.dto.OrderDtos.SessionKotsResponse;
import com.payplate.orderservice.dto.OrderDtos.UpdateKotStatusRequest;
import com.payplate.orderservice.services.KotSseHub;
import com.payplate.orderservice.services.OrderService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/kots")
public class KotController {

    private final OrderService orderService;
    private final KotSseHub sseHub;

    public KotController(OrderService orderService, KotSseHub sseHub) {
        this.orderService = orderService;
        this.sseHub = sseHub;
    }

    @PostMapping
    public ResponseEntity<KotView> placeKot(
            HttpServletRequest req,
            @RequestHeader(value = "X-Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody PlaceKotRequest body) {
        KotView saved = orderService.placeKot(
                (UUID) req.getAttribute("authRestaurantId"),
                (String) req.getAttribute("authRole"),
                (UUID) req.getAttribute("authSubjectId"),
                (UUID) req.getAttribute("authTableSessionId"),
                idempotencyKey,
                body);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/session/{tableSessionId}")
    public SessionKotsResponse getSessionKots(HttpServletRequest req, @PathVariable UUID tableSessionId) {
        return orderService.getSessionKots(
                (UUID) req.getAttribute("authRestaurantId"),
                tableSessionId,
                (String) req.getAttribute("authRole"),
                (UUID) req.getAttribute("authTableSessionId"));
    }

    @GetMapping("/kitchen")
    public List<KotView> getKitchenKots(
            HttpServletRequest req,
            @RequestParam(required = false) UUID stationId) {
        UUID tokenStation = (UUID) req.getAttribute("authStationId");
        UUID filter = stationId != null ? stationId : tokenStation;
        return orderService.getKitchenKots((UUID) req.getAttribute("authRestaurantId"), filter);
    }

    @PatchMapping("/{kotId}/status")
    public KotView updateStatus(
            HttpServletRequest req,
            @PathVariable UUID kotId,
            @Valid @RequestBody UpdateKotStatusRequest body) {
        return orderService.updateKotStatus(
                (UUID) req.getAttribute("authRestaurantId"),
                kotId,
                (String) req.getAttribute("authRole"),
                body.status(),
                body.reason());
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(HttpServletRequest req) {
        UUID restId = (UUID) req.getAttribute("authRestaurantId");
        UUID sessionId = (UUID) req.getAttribute("authTableSessionId");
        return sseHub.subscribe(restId, sessionId);
    }
}
