package com.payplate.authentication.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.payplate.authentication.Entity.RoleType;
import com.payplate.authentication.Entity.User;
import com.payplate.authentication.repository.UserRepository;

@Component
public class SystemAdminSeeder implements CommandLineRunner {

    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final String username;
    private final String password;

    public SystemAdminSeeder(
            UserRepository userRepo,
            PasswordEncoder passwordEncoder,
            @Value("${app.system-admin.username}") String username,
            @Value("${app.system-admin.password}") String password) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
        this.username = username;
        this.password = password;
    }

    @Override
    public void run(String... args) {
        if (userRepo.existsByRole(RoleType.SYSTEM_ADMIN)) {
            return;
        }
        User admin = new User();
        admin.setUsername(username.trim());
        admin.setFullName("Platform System Administrator");
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(RoleType.SYSTEM_ADMIN);
        admin.setActive(true);
        userRepo.save(admin);
    }
}
