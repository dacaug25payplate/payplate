package com.payplate.restaurantservice.security;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final Set<String> FLOOR_ROLES = Set.of("COUNTER_MANAGER", "WAITER");
    private static final Set<String> STAFF_ROLES = Set.of("COUNTER_MANAGER", "WAITER", "KOT_KITCHEN");

    private final GuestJwtService jwtService;
    private final byte[] internalSecretBytes;

    public JwtAuthFilter(
            GuestJwtService jwtService,
            @Value("${app.internal-secret}") String internalSecret) {
        this.jwtService = jwtService;
        this.internalSecretBytes = internalSecret.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String method = request.getMethod();
        String path = request.getRequestURI();

        if (HttpMethod.OPTIONS.matches(method)
                || path.equals("/actuator/health")
                || path.startsWith("/api/v1/public/")) {
            filterChain.doFilter(request, response);
            return;
        }

        if (path.startsWith("/internal/")) {
            String provided = request.getHeader("X-Internal-Secret");
            if (provided == null || !MessageDigest.isEqual(
                    internalSecretBytes, provided.getBytes(StandardCharsets.UTF_8))) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN, "Invalid internal secret");
                return;
            }
            filterChain.doFilter(request, response);
            return;
        }

        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith("Bearer ")) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Missing authorization token");
            return;
        }

        try {
            Claims claims = jwtService.parseAuthToken(header.substring(7));
            String role = claims.get("role", String.class);
            String restId = claims.get("restaurantId", String.class);

            if (path.startsWith("/api/v1/platform/")) {
                if (!"SYSTEM_ADMIN".equals(role)) {
                    response.sendError(HttpServletResponse.SC_FORBIDDEN, "SYSTEM_ADMIN required");
                    return;
                }
            } else if (path.startsWith("/api/v1/restaurant/manage/")) {
                if (!"COUNTER_MANAGER".equals(role) || restId == null) {
                    response.sendError(HttpServletResponse.SC_FORBIDDEN, "COUNTER_MANAGER required");
                    return;
                }
            } else if (path.equals("/api/v1/restaurant/stations")) {
                if (!STAFF_ROLES.contains(role) || restId == null) {
                    response.sendError(HttpServletResponse.SC_FORBIDDEN, "Staff role required");
                    return;
                }
            } else if (path.startsWith("/api/v1/tables/")) {
                if (!FLOOR_ROLES.contains(role) || restId == null) {
                    response.sendError(HttpServletResponse.SC_FORBIDDEN, "Floor staff role required");
                    return;
                }
            } else {
                response.sendError(HttpServletResponse.SC_FORBIDDEN, "Access denied");
                return;
            }

            request.setAttribute("authRole", role);
            if (restId != null) {
                request.setAttribute("authRestaurantId", UUID.fromString(restId));
            }
        } catch (JwtException | IllegalArgumentException ex) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid token");
            return;
        }

        filterChain.doFilter(request, response);
    }
}
