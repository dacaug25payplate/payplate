package com.payplate.restaurantservice.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payplate.restaurantservice.dto.RestaurantDtos.OnboardRestaurantRequest;
import com.payplate.restaurantservice.dto.RestaurantDtos.OnboardRestaurantResponse;
import com.payplate.restaurantservice.dto.RestaurantDtos.RestaurantView;
import com.payplate.restaurantservice.dto.RestaurantDtos.UpdateRestaurantStatusRequest;
import com.payplate.restaurantservice.service.RestaurantManagementService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/platform/restaurants")
public class PlatformRestaurantController {

    private final RestaurantManagementService service;

    public PlatformRestaurantController(RestaurantManagementService service) {
        this.service = service;
    }

    @GetMapping
    public List<RestaurantView> listAll() {
        return service.listAllRestaurants();
    }

    @PostMapping
    public ResponseEntity<OnboardRestaurantResponse> onboard(@Valid @RequestBody OnboardRestaurantRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.onboardRestaurant(req));
    }

    @PatchMapping("/{id}/status")
    public RestaurantView updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateRestaurantStatusRequest req) {
        return service.updateRestaurantStatus(id, req.status());
    }
}
