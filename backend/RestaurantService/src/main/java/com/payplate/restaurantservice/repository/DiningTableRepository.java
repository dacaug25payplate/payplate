package com.payplate.restaurantservice.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.payplate.restaurantservice.entity.DiningTable;

import jakarta.persistence.LockModeType;

public interface DiningTableRepository extends JpaRepository<DiningTable, UUID> {
    List<DiningTable> findByRestaurantIdOrderByTableCodeAsc(UUID restaurantId);
    Optional<DiningTable> findByQrToken(String qrToken);
    boolean existsByRestaurantIdAndTableCodeIgnoreCase(UUID restaurantId, String tableCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM DiningTable t WHERE t.id = :id")
    Optional<DiningTable> findByIdForUpdate(@Param("id") UUID id);

    void deleteByRestaurantId(UUID restaurantId);
}
