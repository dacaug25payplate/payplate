package com.payplate.menuservice.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payplate.menuservice.entities.SubCategory;

public interface SubCategoryRepository extends JpaRepository<SubCategory, UUID> {
    List<SubCategory> findByRestaurantIdOrderByNameAsc(UUID restaurantId);
    boolean existsByRestaurantId(UUID restaurantId);
    boolean existsByRestaurantIdAndNameIgnoreCase(UUID restaurantId, String name);
}
