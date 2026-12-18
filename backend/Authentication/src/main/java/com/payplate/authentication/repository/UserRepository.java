package com.payplate.authentication.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payplate.authentication.Entity.RoleType;
import com.payplate.authentication.Entity.User;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByUsername(String username);
    boolean existsByUsername(String username);
    boolean existsByRole(RoleType role);
    List<User> findByRestaurantIdAndRoleInOrderByCreatedAtDesc(UUID restaurantId, List<RoleType> roles);
    List<User> findByRestaurantIdAndRole(UUID restaurantId, RoleType role);
    void deleteByRestaurantId(UUID restaurantId);
}
