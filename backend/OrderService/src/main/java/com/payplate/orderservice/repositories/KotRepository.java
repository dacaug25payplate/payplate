package com.payplate.orderservice.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payplate.orderservice.entities.Kot;

public interface KotRepository extends JpaRepository<Kot, UUID> {
    Optional<Kot> findByRestaurantIdAndIdempotencyKey(UUID restaurantId, String idempotencyKey);
    int countByTableSessionId(UUID tableSessionId);
    List<Kot> findByRestaurantIdAndTableSessionIdOrderByKotNumberAsc(UUID restaurantId, UUID tableSessionId);
    List<Kot> findByRestaurantIdOrderByCreatedAtDesc(UUID restaurantId);
}
