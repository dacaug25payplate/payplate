package com.payplate.restaurantservice.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payplate.restaurantservice.entity.DiningZone;

public interface DiningZoneRepository extends JpaRepository<DiningZone, UUID> {
    List<DiningZone> findByRestaurantIdOrderBySortOrderAscNameAsc(UUID restaurantId);
    void deleteByRestaurantId(UUID restaurantId);
}
