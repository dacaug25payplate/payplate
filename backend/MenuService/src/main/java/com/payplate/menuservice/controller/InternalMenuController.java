package com.payplate.menuservice.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payplate.menuservice.dto.MenuDtos.ResolveItemsRequest;
import com.payplate.menuservice.dto.MenuDtos.ResolvedMenuItem;
import com.payplate.menuservice.services.MenuService;

@RestController
@RequestMapping("/internal/v1/menu")
public class InternalMenuController {

    private final MenuService menuService;

    public InternalMenuController(MenuService menuService) {
        this.menuService = menuService;
    }

    @PostMapping("/restaurants/{restaurantId}/resolve-items")
    public List<ResolvedMenuItem> resolveItems(
            @PathVariable UUID restaurantId,
            @RequestBody ResolveItemsRequest req) {
        return menuService.resolveAvailableItems(restaurantId, req.itemIds());
    }
}
