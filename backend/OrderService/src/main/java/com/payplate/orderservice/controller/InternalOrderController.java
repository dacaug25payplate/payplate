package com.payplate.orderservice.controller;

import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payplate.orderservice.dto.OrderDtos.SessionBillingSummary;
import com.payplate.orderservice.services.OrderService;

@RestController
@RequestMapping("/internal/v1/kots")
public class InternalOrderController {

    private final OrderService orderService;

    public InternalOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping("/restaurants/{restaurantId}/sessions/{tableSessionId}/summary")
    public SessionBillingSummary getSessionSummary(
            @PathVariable UUID restaurantId,
            @PathVariable UUID tableSessionId) {
        return orderService.getSessionSummary(restaurantId, tableSessionId);
    }
}
