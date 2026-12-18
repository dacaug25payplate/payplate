package com.payplate.authentication.service;

import java.util.List;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payplate.authentication.Entity.RoleType;
import com.payplate.authentication.Entity.User;
import com.payplate.authentication.dto.AuthDtos.CreateRestaurantAdminRequest;
import com.payplate.authentication.dto.AuthDtos.CreateStaffRequest;
import com.payplate.authentication.dto.AuthDtos.LoginResponse;
import com.payplate.authentication.dto.AuthDtos.UserView;
import com.payplate.authentication.repository.UserRepository;
import com.payplate.authentication.security.JwtService;

@Service
public class UserService {

    private static final List<RoleType> RESTAURANT_STAFF_ROLES = List.of(RoleType.WAITER, RoleType.KOT_KITCHEN);

    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(UserRepository userRepo, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public LoginResponse login(String username, String rawPassword) {
        User user = userRepo.findByUsername(username.trim())
                .orElseThrow(() -> new IllegalArgumentException("Invalid username or password"));

        if (!passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid username or password");
        }
        if (!user.isActive()) {
            throw new SecurityException("Account is suspended");
        }
        return new LoginResponse(jwtService.generateAuthToken(user), UserView.from(user));
    }

    public UserView getProfile(UUID userId) {
        return userRepo.findById(userId)
                .map(UserView::from)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    @Transactional
    public void changePassword(UUID userId, String currentPassword, String newPassword) {
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepo.save(user);
    }

    @Transactional
    public UserView createRestaurantAdmin(CreateRestaurantAdminRequest req) {
        return createUser(
                req.restaurantId(), null, req.username(), req.fullName(),
                req.password(), req.mobileNo(), RoleType.COUNTER_MANAGER);
    }

    @Transactional
    public UserView createStaff(UUID restaurantId, CreateStaffRequest req) {
        if (restaurantId == null) {
            throw new SecurityException("Restaurant scope is required");
        }
        if (!RESTAURANT_STAFF_ROLES.contains(req.role())) {
            throw new IllegalArgumentException("Staff role must be WAITER or KOT_KITCHEN");
        }
        return createUser(
                restaurantId, req.kitchenStationId(), req.username(), req.fullName(),
                req.password(), req.mobileNo(), req.role());
    }

    public List<UserView> listStaff(UUID restaurantId) {
        return userRepo.findByRestaurantIdAndRoleInOrderByCreatedAtDesc(restaurantId, RESTAURANT_STAFF_ROLES)
                .stream()
                .map(UserView::from)
                .toList();
    }

    public List<UserView> listRestaurantManagers(UUID restaurantId) {
        return userRepo.findByRestaurantIdAndRole(restaurantId, RoleType.COUNTER_MANAGER)
                .stream()
                .map(UserView::from)
                .toList();
    }

    @Transactional
    public UserView setStaffActive(UUID restaurantId, UUID staffId, boolean active) {
        User staff = loadTenantStaff(restaurantId, staffId);
        staff.setActive(active);
        return UserView.from(userRepo.save(staff));
    }

    @Transactional
    public void resetStaffPassword(UUID restaurantId, UUID staffId, String newPassword) {
        User staff = loadTenantStaff(restaurantId, staffId);
        staff.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepo.save(staff);
    }

    @Transactional
    public void deleteStaff(UUID restaurantId, UUID staffId) {
        User staff = loadTenantStaff(restaurantId, staffId);
        userRepo.delete(staff);
    }

    @Transactional
    public void resetUserPasswordAsSystemAdmin(UUID userId, String newPassword) {
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (user.getRole() == RoleType.SYSTEM_ADMIN) {
            throw new SecurityException("Cannot reset system admin via platform endpoint");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepo.save(user);
    }

    @Transactional
    public void deleteByRestaurantId(UUID restaurantId) {
        userRepo.deleteByRestaurantId(restaurantId);
    }

    private User loadTenantStaff(UUID restaurantId, UUID staffId) {
        User user = userRepo.findById(staffId)
                .orElseThrow(() -> new IllegalArgumentException("Staff user not found"));
        if (!restaurantId.equals(user.getRestaurantId()) || !RESTAURANT_STAFF_ROLES.contains(user.getRole())) {
            throw new SecurityException("Access denied for this staff account");
        }
        return user;
    }

    private UserView createUser(
            UUID restaurantId,
            UUID kitchenStationId,
            String username,
            String fullName,
            String rawPassword,
            String mobileNo,
            RoleType role) {
        String cleanUsername = username.trim();
        if (userRepo.existsByUsername(cleanUsername)) {
            throw new IllegalStateException("USERNAME_EXISTS");
        }
        User user = new User();
        user.setRestaurantId(restaurantId);
        user.setKitchenStationId(role == RoleType.KOT_KITCHEN ? kitchenStationId : null);
        user.setUsername(cleanUsername);
        user.setFullName(fullName.trim());
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setMobileNo(mobileNo != null ? mobileNo.trim() : null);
        user.setRole(role);
        user.setActive(true);
        return UserView.from(userRepo.save(user));
    }
}
