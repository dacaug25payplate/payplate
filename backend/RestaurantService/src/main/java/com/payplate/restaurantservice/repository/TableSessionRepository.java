package com.payplate.restaurantservice.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payplate.restaurantservice.entity.SessionStatus;
import com.payplate.restaurantservice.entity.TableSession;

public interface TableSessionRepository extends JpaRepository<TableSession, UUID> {
    Optional<TableSession> findFirstByTableIdAndStatusInOrderByOpenedAtDesc(UUID tableId, Collection<SessionStatus> statuses);
    List<TableSession> findByRestaurantIdAndStatusInOrderByOpenedAtDesc(UUID restaurantId, Collection<SessionStatus> statuses);
}
