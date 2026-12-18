package com.payplate.menuservice.controller;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.payplate.menuservice.dto.MenuDtos.AvailabilityRequest;
import com.payplate.menuservice.dto.MenuDtos.CategoryView;
import com.payplate.menuservice.dto.MenuDtos.MenuCatalogResponse;
import com.payplate.menuservice.dto.MenuDtos.MenuItemView;
import com.payplate.menuservice.dto.MenuDtos.NamedCreateRequest;
import com.payplate.menuservice.dto.MenuDtos.SubCategoryView;
import com.payplate.menuservice.entities.DietaryType;
import com.payplate.menuservice.services.MenuService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
public class MenuManageController {

    private final MenuService menuService;

    public MenuManageController(MenuService menuService) {
        this.menuService = menuService;
    }

    @GetMapping("/api/v1/public/menu/{restaurantId}")
    public MenuCatalogResponse getPublicCatalog(@PathVariable UUID restaurantId) {
        return menuService.getCatalog(restaurantId, true);
    }

    @GetMapping({"/api/v1/menu/catalog", "/api/v1/menu/manage/catalog"})
    public MenuCatalogResponse getStaffCatalog(HttpServletRequest req) {
        return menuService.getCatalog((UUID) req.getAttribute("authRestaurantId"), false);
    }

    @PostMapping("/api/v1/menu/manage/categories")
    public ResponseEntity<CategoryView> createCategory(
            HttpServletRequest req, @Valid @RequestBody NamedCreateRequest body) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(menuService.createCategory((UUID) req.getAttribute("authRestaurantId"), body.name()));
    }

    @PostMapping("/api/v1/menu/manage/subcategories")
    public ResponseEntity<SubCategoryView> createSubCategory(
            HttpServletRequest req, @Valid @RequestBody NamedCreateRequest body) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(menuService.createSubCategory((UUID) req.getAttribute("authRestaurantId"), body.name()));
    }

    @PostMapping("/api/v1/menu/manage/items")
    public ResponseEntity<MenuItemView> createItem(
            HttpServletRequest req,
            @RequestParam String name,
            @RequestParam(required = false) String description,
            @RequestParam BigDecimal price,
            @RequestParam UUID categoryId,
            @RequestParam UUID subCategoryId,
            @RequestParam(required = false) UUID kitchenStationId,
            @RequestParam(required = false) DietaryType dietaryType,
            @RequestParam(required = false) Integer prepTimeMinutes,
            @RequestParam(required = false) MultipartFile image) throws IOException {
        return ResponseEntity.status(HttpStatus.CREATED).body(menuService.createItem(
                (UUID) req.getAttribute("authRestaurantId"), name, description, price,
                categoryId, subCategoryId, kitchenStationId, dietaryType, prepTimeMinutes, image));
    }

    @PutMapping("/api/v1/menu/manage/items/{id}")
    public MenuItemView updateItem(
            HttpServletRequest req,
            @PathVariable UUID id,
            @RequestParam String name,
            @RequestParam(required = false) String description,
            @RequestParam BigDecimal price,
            @RequestParam UUID categoryId,
            @RequestParam UUID subCategoryId,
            @RequestParam(required = false) UUID kitchenStationId,
            @RequestParam(required = false) DietaryType dietaryType,
            @RequestParam(required = false) Integer prepTimeMinutes,
            @RequestParam(required = false) MultipartFile image) throws IOException {
        return menuService.updateItem(
                (UUID) req.getAttribute("authRestaurantId"), id, name, description, price,
                categoryId, subCategoryId, kitchenStationId, dietaryType, prepTimeMinutes, image);
    }

    @PatchMapping("/api/v1/menu/manage/items/{id}/availability")
    public MenuItemView setAvailability(
            HttpServletRequest req, @PathVariable UUID id, @RequestBody AvailabilityRequest body) {
        return menuService.setAvailability((UUID) req.getAttribute("authRestaurantId"), id, body.available());
    }

    @DeleteMapping("/api/v1/menu/manage/items/{id}")
    public ResponseEntity<Void> deleteItem(HttpServletRequest req, @PathVariable UUID id) {
        menuService.deleteItem((UUID) req.getAttribute("authRestaurantId"), id);
        return ResponseEntity.noContent().build();
    }
}
