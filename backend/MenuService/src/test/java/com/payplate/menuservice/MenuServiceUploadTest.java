package com.payplate.menuservice;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import com.payplate.menuservice.entities.Category;
import com.payplate.menuservice.entities.DietaryType;
import com.payplate.menuservice.entities.MenuItem;
import com.payplate.menuservice.entities.SubCategory;
import com.payplate.menuservice.repositories.CategoryRepository;
import com.payplate.menuservice.repositories.MenuRepository;
import com.payplate.menuservice.repositories.SubCategoryRepository;
import com.payplate.menuservice.services.MenuService;

@ExtendWith(MockitoExtension.class)
class MenuServiceUploadTest {

    @Mock private CategoryRepository categoryRepository;
    @Mock private SubCategoryRepository subCategoryRepository;
    @Mock private MenuRepository menuRepository;

    @InjectMocks
    private MenuService menuService;

    @TempDir
    Path tempDir;

    @Test
    void createItemSanitizesFilenameAndStoresInUploadDir() throws Exception {
        ReflectionTestUtils.setField(menuService, "uploadDir", tempDir.toString());
        UUID restId = UUID.randomUUID();
        UUID catId = UUID.randomUUID();
        UUID subId = UUID.randomUUID();

        Category cat = new Category();
        cat.setId(catId);
        cat.setRestaurantId(restId);
        cat.setName("Veg");

        SubCategory sub = new SubCategory();
        sub.setId(subId);
        sub.setRestaurantId(restId);
        sub.setName("Starter");

        when(categoryRepository.findById(catId)).thenReturn(Optional.of(cat));
        when(subCategoryRepository.findById(subId)).thenReturn(Optional.of(sub));
        when(menuRepository.save(any(MenuItem.class))).thenAnswer(inv -> {
            MenuItem m = inv.getArgument(0);
            m.setId(UUID.randomUUID());
            return m;
        });

        MockMultipartFile file = new MockMultipartFile(
                "image", "../../evil path/Paneer Tikka.png", "image/png", new byte[] {1, 2, 3});

        var saved = menuService.createItem(
                restId, "Paneer Tikka", "Grilled paneer", new BigDecimal("250.00"),
                catId, subId, null, DietaryType.VEG, 15, file);

        assertTrue(saved.imageUrl().startsWith("/images/menu/"));
        assertFalse(saved.imageUrl().contains(".."));
        assertEquals(1L, Files.list(tempDir).count());
    }

    @Test
    void resolveItemsRejectsOutOfStockOrForeignItems() {
        UUID restId = UUID.randomUUID();
        UUID itemId = UUID.randomUUID();

        MenuItem unavailable = new MenuItem();
        unavailable.setId(itemId);
        unavailable.setRestaurantId(restId);
        unavailable.setName("Sold Out Dish");
        unavailable.setPrice(new BigDecimal("180.00"));
        unavailable.setAvailable(false);

        when(menuRepository.findByRestaurantIdAndIdIn(restId, List.of(itemId))).thenReturn(List.of(unavailable));

        assertThrows(IllegalStateException.class,
                () -> menuService.resolveAvailableItems(restId, List.of(itemId)));
    }
}
