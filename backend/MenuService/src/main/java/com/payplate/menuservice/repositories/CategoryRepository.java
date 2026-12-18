package com.payplate.menuservice.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payplate.menuservice.entities.Category;

public interface CategoryRepository extends JpaRepository<Category, UUID> {
    List<Category> findByRestaurantIdOrderByNameAsc(UUID restaurantId);
    boolean existsByRestaurantId(UUID restaurantId);
    boolean existsByRestaurantIdAndNameIgnoreCase(UUID restaurantId, String name);
}
