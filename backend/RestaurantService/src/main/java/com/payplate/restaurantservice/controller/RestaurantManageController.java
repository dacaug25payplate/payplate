package com.payplate.restaurantservice.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.payplate.restaurantservice.dto.RestaurantDtos.CreateStationRequest;
import com.payplate.restaurantservice.dto.RestaurantDtos.CreateZoneRequest;
import com.payplate.restaurantservice.dto.RestaurantDtos.RestaurantView;
import com.payplate.restaurantservice.dto.RestaurantDtos.StationView;
import com.payplate.restaurantservice.dto.RestaurantDtos.TableLayoutUpdate;
import com.payplate.restaurantservice.dto.RestaurantDtos.TableView;
import com.payplate.restaurantservice.dto.RestaurantDtos.UpdateRestaurantSettingsRequest;
import com.payplate.restaurantservice.dto.RestaurantDtos.UpsertTableRequest;
import com.payplate.restaurantservice.dto.RestaurantDtos.ZoneView;
import com.payplate.restaurantservice.service.RestaurantManagementService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
public class RestaurantManageController {

    private final RestaurantManagementService service;

    public RestaurantManageController(RestaurantManagementService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/restaurant/manage/settings")
    public RestaurantView getSettings(HttpServletRequest req) {
        return service.getRestaurant(restId(req));
    }

    @PutMapping("/api/v1/restaurant/manage/settings")
    public RestaurantView updateSettings(
            HttpServletRequest req,
            @Valid @RequestBody UpdateRestaurantSettingsRequest body) {
        return service.updateSettings(restId(req), body);
    }

    @GetMapping("/api/v1/restaurant/stations")
    public List<StationView> listStations(HttpServletRequest req) {
        return service.listStations(restId(req));
    }

    @PostMapping("/api/v1/restaurant/manage/stations")
    public ResponseEntity<StationView> createStation(
            HttpServletRequest req,
            @Valid @RequestBody CreateStationRequest body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createStation(restId(req), body));
    }

    @DeleteMapping("/api/v1/restaurant/manage/stations/{id}")
    public ResponseEntity<Void> deleteStation(HttpServletRequest req, @PathVariable UUID id) {
        service.deleteStation(restId(req), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/v1/restaurant/manage/zones")
    public List<ZoneView> listZones(HttpServletRequest req) {
        return service.listZones(restId(req));
    }

    @PostMapping("/api/v1/restaurant/manage/zones")
    public ResponseEntity<ZoneView> createZone(
            HttpServletRequest req,
            @Valid @RequestBody CreateZoneRequest body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createZone(restId(req), body));
    }

    @PostMapping("/api/v1/restaurant/manage/tables")
    public ResponseEntity<TableView> createTable(
            HttpServletRequest req,
            @Valid @RequestBody UpsertTableRequest body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createTable(restId(req), body));
    }

    @PutMapping("/api/v1/restaurant/manage/tables/layout")
    public ResponseEntity<Void> saveLayout(
            HttpServletRequest req,
            @RequestBody List<TableLayoutUpdate> updates) {
        service.saveTableLayout(restId(req), updates);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/v1/restaurant/manage/tables/{id}/regenerate-qr")
    public TableView regenerateQr(HttpServletRequest req, @PathVariable UUID id) {
        return service.regenerateQrToken(restId(req), id);
    }

    @DeleteMapping("/api/v1/restaurant/manage/tables/{id}")
    public ResponseEntity<Void> deleteTable(HttpServletRequest req, @PathVariable UUID id) {
        service.deleteTable(restId(req), id);
        return ResponseEntity.noContent().build();
    }

    private UUID restId(HttpServletRequest req) {
        return (UUID) req.getAttribute("authRestaurantId");
    }
}
