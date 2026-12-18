package com.payplate.restaurantservice.controller;

import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payplate.restaurantservice.dto.RestaurantDtos.SessionView;
import com.payplate.restaurantservice.dto.RestaurantDtos.TableBoardResponse;
import com.payplate.restaurantservice.dto.RestaurantDtos.TableView;
import com.payplate.restaurantservice.service.QrSessionService;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/v1/tables")
public class TableOperationsController {

    private final QrSessionService qrService;

    public TableOperationsController(QrSessionService qrService) {
        this.qrService = qrService;
    }

    @GetMapping("/board")
    public TableBoardResponse getBoard(HttpServletRequest req) {
        return qrService.getTableBoard((UUID) req.getAttribute("authRestaurantId"));
    }

    @PostMapping("/{tableId}/open")
    public SessionView openTable(HttpServletRequest req, @PathVariable UUID tableId) {
        return qrService.openTableByStaff((UUID) req.getAttribute("authRestaurantId"), tableId);
    }

    @PostMapping("/{tableId}/clean")
    public TableView cleanTable(HttpServletRequest req, @PathVariable UUID tableId) {
        return qrService.markTableAvailable((UUID) req.getAttribute("authRestaurantId"), tableId);
    }
}
