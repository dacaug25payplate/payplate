package com.payplate.restaurantservice.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payplate.restaurantservice.entity.KitchenStation;

public interface KitchenStationRepository extends JpaRepository<KitchenStation, UUID> {
    List<KitchenStation> findByRestaurantIdOrderByNameAsc(UUID restaurantId);
    void deleteByRestaurantId(UUID restaurantId);
}
