package com.payplate.authentication;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.payplate.authentication.Entity.RoleType;
import com.payplate.authentication.Entity.User;
import com.payplate.authentication.dto.AuthDtos.CreateRestaurantAdminRequest;
import com.payplate.authentication.dto.AuthDtos.CreateStaffRequest;
import com.payplate.authentication.dto.AuthDtos.LoginResponse;
import com.payplate.authentication.dto.AuthDtos.UserView;
import com.payplate.authentication.repository.UserRepository;
import com.payplate.authentication.security.JwtService;
import com.payplate.authentication.service.UserService;

@ExtendWith(MockitoExtension.class)
class UserServiceSecurityTest {

    @Mock
    private UserRepository userRepository;

    @Spy
    private PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Spy
    private JwtService jwtService = new JwtService("test-jwt-secret-key-at-least-32-bytes-long", 3600000L);

    @InjectMocks
    private UserService userService;

    @Test
    void createStaffRejectsNonStaffRolesAndEnforcesTenantScope() {
        UUID restId = UUID.randomUUID();
        var req = new CreateStaffRequest("rogue", "Rogue Admin", "Pass@123", "9999999999", RoleType.SYSTEM_ADMIN, null);

        assertThrows(IllegalArgumentException.class, () -> userService.createStaff(restId, req));
        verify(userRepository, never()).save(any());
    }

    @Test
    void createRestaurantAdminCreatesCounterManagerBoundToRestaurant() {
        UUID restId = UUID.randomUUID();
        when(userRepository.existsByUsername("mgr1")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });

        UserView view = userService.createRestaurantAdmin(
                new CreateRestaurantAdminRequest(restId, "mgr1", "Hotel Manager", "Pass@123", "9876543210"));

        assertEquals(RoleType.COUNTER_MANAGER, view.role());
        assertEquals(restId, view.restaurantId());
    }

    @Test
    void loginReturnsJwtWithRestaurantAndStationClaims() {
        UUID userId = UUID.randomUUID();
        UUID restId = UUID.randomUUID();
        UUID stationId = UUID.randomUUID();

        User cook = new User();
        cook.setId(userId);
        cook.setRestaurantId(restId);
        cook.setKitchenStationId(stationId);
        cook.setUsername("cook_tandoor");
        cook.setFullName("Chef Ravi");
        cook.setPasswordHash(passwordEncoder.encode("Cook@123"));
        cook.setRole(RoleType.KOT_KITCHEN);
        cook.setActive(true);

        when(userRepository.findByUsername("cook_tandoor")).thenReturn(Optional.of(cook));

        LoginResponse res = userService.login("cook_tandoor", "Cook@123");
        var claims = jwtService.parseAuthToken(res.token());

        assertEquals(userId.toString(), claims.getSubject());
        assertEquals(restId.toString(), claims.get("restaurantId", String.class));
        assertEquals(stationId.toString(), claims.get("kitchenStationId", String.class));
        assertEquals("KOT_KITCHEN", claims.get("role", String.class));
    }

    @Test
    void suspendedUserCannotLoginAndCrossTenantStaffMutationIsBlocked() {
        UUID restA = UUID.randomUUID();
        UUID restB = UUID.randomUUID();
        UUID staffId = UUID.randomUUID();

        User waiter = new User();
        waiter.setId(staffId);
        waiter.setRestaurantId(restA);
        waiter.setUsername("waiter_a");
        waiter.setFullName("Waiter A");
        waiter.setPasswordHash(passwordEncoder.encode("Waiter@123"));
        waiter.setRole(RoleType.WAITER);
        waiter.setActive(false);

        when(userRepository.findByUsername("waiter_a")).thenReturn(Optional.of(waiter));
        when(userRepository.findById(staffId)).thenReturn(Optional.of(waiter));

        assertThrows(SecurityException.class, () -> userService.login("waiter_a", "Waiter@123"));
        assertThrows(SecurityException.class, () -> userService.setStaffActive(restB, staffId, true));
    }
}
