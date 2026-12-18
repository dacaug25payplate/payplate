package com.payplate.menuservice.repositories;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payplate.menuservice.entities.MenuItem;

public interface MenuRepository extends JpaRepository<MenuItem, UUID> {
    List<MenuItem> findByRestaurantIdOrderByNameAsc(UUID restaurantId);
    List<MenuItem> findByRestaurantIdAndAvailableTrueOrderByNameAsc(UUID restaurantId);
    List<MenuItem> findByRestaurantIdAndIdIn(UUID restaurantId, Collection<UUID> ids);
}
