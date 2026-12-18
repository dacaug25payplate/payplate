package com.payplate.menuservice.security;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Set;
import java.util.UUID;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final Set<String> STAFF_ROLES = Set.of("COUNTER_MANAGER", "WAITER", "KOT_KITCHEN");
    private final SecretKey signingKey;
    private final byte[] internalSecretBytes;

    public JwtAuthFilter(
            @Value("${jwt.secret}") String secret,
            @Value("${app.internal-secret}") String internalSecret) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("jwt.secret must be at least 32 bytes");
        }
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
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
                || path.startsWith("/api/v1/public/")
                || (HttpMethod.GET.matches(method) && path.startsWith("/images/"))) {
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
            Claims claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(header.substring(7))
                    .getPayload();
            if (!"AUTH".equals(claims.get("type", String.class))) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid token type");
                return;
            }

            String role = claims.get("role", String.class);
            String restId = claims.get("restaurantId", String.class);
            if (restId == null) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN, "Restaurant scope required");
                return;
            }

            if (path.startsWith("/api/v1/menu/manage/") && !"COUNTER_MANAGER".equals(role)) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN, "COUNTER_MANAGER required");
                return;
            }
            if (path.equals("/api/v1/menu/catalog") && !STAFF_ROLES.contains(role)) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN, "Staff role required");
                return;
            }

            request.setAttribute("authRole", role);
            request.setAttribute("authRestaurantId", UUID.fromString(restId));
        } catch (JwtException | IllegalArgumentException ex) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid or expired token");
            return;
        }

        filterChain.doFilter(request, response);
    }
}
