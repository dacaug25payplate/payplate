package com.payplate.menuservice.services;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.payplate.menuservice.dto.MenuDtos.CategoryView;
import com.payplate.menuservice.dto.MenuDtos.MenuCatalogResponse;
import com.payplate.menuservice.dto.MenuDtos.MenuItemView;
import com.payplate.menuservice.dto.MenuDtos.ResolvedMenuItem;
import com.payplate.menuservice.dto.MenuDtos.SubCategoryView;
import com.payplate.menuservice.entities.Category;
import com.payplate.menuservice.entities.DietaryType;
import com.payplate.menuservice.entities.MenuItem;
import com.payplate.menuservice.entities.SubCategory;
import com.payplate.menuservice.repositories.CategoryRepository;
import com.payplate.menuservice.repositories.MenuRepository;
import com.payplate.menuservice.repositories.SubCategoryRepository;

@Service
@Transactional
public class MenuService {

    private static final String IMAGE_URL_PREFIX = "/images/menu/";
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".png", ".jpg", ".jpeg", ".webp", ".gif");

    @Value("${app.upload.dir:uploads/menu}")
    private String uploadDir;

    private final CategoryRepository categoryRepo;
    private final SubCategoryRepository subCategoryRepo;
    private final MenuRepository menuRepo;

    public MenuService(
            CategoryRepository categoryRepo,
            SubCategoryRepository subCategoryRepo,
            MenuRepository menuRepo) {
        this.categoryRepo = categoryRepo;
        this.subCategoryRepo = subCategoryRepo;
        this.menuRepo = menuRepo;
    }

    public MenuCatalogResponse getCatalog(UUID restaurantId, boolean onlyAvailable) {
        ensureDefaultTaxonomy(restaurantId);
        var categories = categoryRepo.findByRestaurantIdOrderByNameAsc(restaurantId).stream()
                .map(CategoryView::from).toList();
        var subCategories = subCategoryRepo.findByRestaurantIdOrderByNameAsc(restaurantId).stream()
                .map(SubCategoryView::from).toList();
        var items = (onlyAvailable
                ? menuRepo.findByRestaurantIdAndAvailableTrueOrderByNameAsc(restaurantId)
                : menuRepo.findByRestaurantIdOrderByNameAsc(restaurantId))
                .stream().map(MenuItemView::from).toList();
        return new MenuCatalogResponse(categories, subCategories, items);
    }

    public CategoryView createCategory(UUID restaurantId, String name) {
        String clean = name.trim();
        if (categoryRepo.existsByRestaurantIdAndNameIgnoreCase(restaurantId, clean)) {
            throw new IllegalStateException("Category already exists");
        }
        Category c = new Category();
        c.setRestaurantId(restaurantId);
        c.setName(clean);
        return CategoryView.from(categoryRepo.save(c));
    }

    public SubCategoryView createSubCategory(UUID restaurantId, String name) {
        String clean = name.trim();
        if (subCategoryRepo.existsByRestaurantIdAndNameIgnoreCase(restaurantId, clean)) {
            throw new IllegalStateException("Subcategory already exists");
        }
        SubCategory sc = new SubCategory();
        sc.setRestaurantId(restaurantId);
        sc.setName(clean);
        return SubCategoryView.from(subCategoryRepo.save(sc));
    }

    public MenuItemView createItem(
            UUID restaurantId,
            String name,
            String description,
            BigDecimal price,
            UUID categoryId,
            UUID subCategoryId,
            UUID kitchenStationId,
            DietaryType dietaryType,
            Integer prepTimeMinutes,
            MultipartFile image) throws IOException {
        validateItemFields(name, price);
        Category category = getTenantCategory(restaurantId, categoryId);
        SubCategory subCategory = getTenantSubCategory(restaurantId, subCategoryId);

        MenuItem item = new MenuItem();
        item.setRestaurantId(restaurantId);
        item.setKitchenStationId(kitchenStationId);
        item.setName(name.trim());
        item.setDescription(description != null ? description.trim() : "");
        item.setPrice(price);
        item.setDietaryType(dietaryType != null ? dietaryType : DietaryType.VEG);
        item.setPrepTimeMinutes(prepTimeMinutes != null && prepTimeMinutes > 0 ? prepTimeMinutes : 15);
        item.setCategory(category);
        item.setSubCategory(subCategory);
        item.setAvailable(true);
        item.setImageUrl(image != null && !image.isEmpty() ? IMAGE_URL_PREFIX + storeImage(image) : "");
        return MenuItemView.from(menuRepo.save(item));
    }

    public MenuItemView updateItem(
            UUID restaurantId,
            UUID itemId,
            String name,
            String description,
            BigDecimal price,
            UUID categoryId,
            UUID subCategoryId,
            UUID kitchenStationId,
            DietaryType dietaryType,
            Integer prepTimeMinutes,
            MultipartFile image) throws IOException {
        validateItemFields(name, price);
        MenuItem item = getTenantItem(restaurantId, itemId);
        item.setName(name.trim());
        item.setDescription(description != null ? description.trim() : "");
        item.setPrice(price);
        item.setCategory(getTenantCategory(restaurantId, categoryId));
        item.setSubCategory(getTenantSubCategory(restaurantId, subCategoryId));
        item.setKitchenStationId(kitchenStationId);
        if (dietaryType != null) item.setDietaryType(dietaryType);
        if (prepTimeMinutes != null && prepTimeMinutes > 0) item.setPrepTimeMinutes(prepTimeMinutes);

        if (image != null && !image.isEmpty()) {
            String newFileName = storeImage(image);
            deleteImageIfPresent(item.getImageUrl());
            item.setImageUrl(IMAGE_URL_PREFIX + newFileName);
        }
        return MenuItemView.from(menuRepo.save(item));
    }

    public MenuItemView setAvailability(UUID restaurantId, UUID itemId, boolean available) {
        MenuItem item = getTenantItem(restaurantId, itemId);
        item.setAvailable(available);
        return MenuItemView.from(menuRepo.save(item));
    }

    public void deleteItem(UUID restaurantId, UUID itemId) {
        MenuItem item = getTenantItem(restaurantId, itemId);
        deleteImageIfPresent(item.getImageUrl());
        menuRepo.delete(item);
    }

    @Transactional(readOnly = true)
    public List<ResolvedMenuItem> resolveAvailableItems(UUID restaurantId, List<UUID> itemIds) {
        if (itemIds == null || itemIds.isEmpty()) {
            throw new IllegalArgumentException("At least one menu item ID is required");
        }
        List<MenuItem> found = menuRepo.findByRestaurantIdAndIdIn(restaurantId, itemIds);
        if (found.size() != Set.copyOf(itemIds).size()) {
            throw new IllegalArgumentException("One or more menu items do not belong to this restaurant");
        }
        for (MenuItem item : found) {
            if (!item.isAvailable()) {
                throw new IllegalStateException("Dish is currently out of stock: " + item.getName());
            }
        }
        return found.stream()
                .map(m -> new ResolvedMenuItem(m.getId(), m.getName(), m.getPrice(), m.getKitchenStationId()))
                .toList();
    }

    private void ensureDefaultTaxonomy(UUID restaurantId) {
        if (!categoryRepo.existsByRestaurantId(restaurantId)) {
            for (String name : List.of("Veg", "Non-Veg")) {
                Category c = new Category();
                c.setRestaurantId(restaurantId);
                c.setName(name);
                categoryRepo.save(c);
            }
        }
        if (!subCategoryRepo.existsByRestaurantId(restaurantId)) {
            for (String name : List.of("Starter", "Main Course", "Tandoor", "Desserts", "Beverages")) {
                SubCategory sc = new SubCategory();
                sc.setRestaurantId(restaurantId);
                sc.setName(name);
                subCategoryRepo.save(sc);
            }
        }
    }

    private Category getTenantCategory(UUID restaurantId, UUID categoryId) {
        Category c = categoryRepo.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException("Category not found"));
        if (!restaurantId.equals(c.getRestaurantId())) throw new SecurityException("Access denied");
        return c;
    }

    private SubCategory getTenantSubCategory(UUID restaurantId, UUID subCategoryId) {
        SubCategory sc = subCategoryRepo.findById(subCategoryId)
                .orElseThrow(() -> new IllegalArgumentException("SubCategory not found"));
        if (!restaurantId.equals(sc.getRestaurantId())) throw new SecurityException("Access denied");
        return sc;
    }

    private MenuItem getTenantItem(UUID restaurantId, UUID itemId) {
        MenuItem item = menuRepo.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("Menu item not found"));
        if (!restaurantId.equals(item.getRestaurantId())) throw new SecurityException("Access denied");
        return item;
    }

    private void validateItemFields(String name, BigDecimal price) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("Menu name is required");
        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Price must be greater than zero");
        }
    }

    private String storeImage(MultipartFile image) throws IOException {
        String original = image.getOriginalFilename();
        String baseName = original != null ? Paths.get(original).getFileName().toString() : "image.png";
        String sanitized = baseName.replaceAll("[^a-zA-Z0-9._-]", "_");
        int dotIdx = sanitized.lastIndexOf('.');
        String ext = dotIdx >= 0 ? sanitized.substring(dotIdx).toLowerCase(Locale.ROOT) : "";
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new IllegalArgumentException("Unsupported image format. Allowed: png, jpg, jpeg, webp, gif");
        }
        Path uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(uploadRoot);
        String fileName = System.currentTimeMillis() + "_" + UUID.randomUUID().toString().substring(0, 8) + "_" + sanitized;
        Path targetPath = uploadRoot.resolve(fileName).normalize();
        if (!targetPath.startsWith(uploadRoot)) throw new IllegalArgumentException("Invalid image filename");
        Files.write(targetPath, image.getBytes());
        return fileName;
    }

    private void deleteImageIfPresent(String imageUrl) {
        if (imageUrl == null || !imageUrl.startsWith(IMAGE_URL_PREFIX)) return;
        String fileName = Paths.get(imageUrl.substring(IMAGE_URL_PREFIX.length())).getFileName().toString();
        Path uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        Path targetPath = uploadRoot.resolve(fileName).normalize();
        if (!targetPath.startsWith(uploadRoot)) return;
        try {
            Files.deleteIfExists(targetPath);
        } catch (IOException e) {
            throw new RuntimeException("Failed to delete image file", e);
        }
    }
}
