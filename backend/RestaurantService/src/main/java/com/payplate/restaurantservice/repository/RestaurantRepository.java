package com.payplate.restaurantservice.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payplate.restaurantservice.entity.Restaurant;

public interface RestaurantRepository extends JpaRepository<Restaurant, UUID> {
    boolean existsBySlug(String slug);
    List<Restaurant> findAllByOrderByCreatedAtDesc();
}
