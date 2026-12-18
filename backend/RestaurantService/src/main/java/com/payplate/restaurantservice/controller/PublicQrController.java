package com.payplate.restaurantservice.controller;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payplate.restaurantservice.dto.RestaurantDtos.QrEntryResponse;
import com.payplate.restaurantservice.service.QrSessionService;

@RestController
@RequestMapping("/api/v1/public/qr")
public class PublicQrController {

    private final QrSessionService qrService;

    public PublicQrController(QrSessionService qrService) {
        this.qrService = qrService;
    }

    @PostMapping("/{qrToken}/enter")
    public QrEntryResponse enterTable(@PathVariable String qrToken) {
        return qrService.enterByQr(qrToken);
    }
}
