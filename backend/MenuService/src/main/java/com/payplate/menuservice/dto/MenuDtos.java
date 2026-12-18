package com.payplate.menuservice.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import com.payplate.menuservice.entities.Category;
import com.payplate.menuservice.entities.DietaryType;
import com.payplate.menuservice.entities.MenuItem;
import com.payplate.menuservice.entities.SubCategory;

import jakarta.validation.constraints.NotBlank;

public final class MenuDtos {
    private MenuDtos() {}

    public record CategoryView(UUID id, String name) {
        public static CategoryView from(Category c) { return new CategoryView(c.getId(), c.getName()); }
    }

    public record SubCategoryView(UUID id, String name) {
        public static SubCategoryView from(SubCategory s) { return new SubCategoryView(s.getId(), s.getName()); }
    }

    public record MenuItemView(
        UUID id,
        UUID restaurantId,
        UUID kitchenStationId,
        String name,
        String description,
        BigDecimal price,
        DietaryType dietaryType,
        boolean available,
        int prepTimeMinutes,
        CategoryView category,
        SubCategoryView subCategory,
        String imageUrl
    ) {
        public static MenuItemView from(MenuItem m) {
            return new MenuItemView(
                m.getId(), m.getRestaurantId(), m.getKitchenStationId(),
                m.getName(), m.getDescription(), m.getPrice(),
                m.getDietaryType(), m.isAvailable(), m.getPrepTimeMinutes(),
                CategoryView.from(m.getCategory()), SubCategoryView.from(m.getSubCategory()),
                m.getImageUrl()
            );
        }
    }

    public record MenuCatalogResponse(
        List<CategoryView> categories,
        List<SubCategoryView> subCategories,
        List<MenuItemView> items
    ) {}

    public record NamedCreateRequest(@NotBlank String name) {}
    public record AvailabilityRequest(boolean available) {}
    public record ResolveItemsRequest(List<UUID> itemIds) {}
    public record ResolvedMenuItem(UUID id, String name, BigDecimal price, UUID kitchenStationId) {}
}
