package com.payplate.authentication.security;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.payplate.authentication.Entity.RoleType;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final TokenRevocationStore revocationStore;
    private final byte[] internalSecretBytes;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            TokenRevocationStore revocationStore,
            @Value("${app.internal-secret}") String internalSecret) {
        this.jwtService = jwtService;
        this.revocationStore = revocationStore;
        this.internalSecretBytes = internalSecret.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String path = request.getRequestURI();
        if (path.startsWith("/internal/")) {
            String provided = request.getHeader("X-Internal-Secret");
            if (provided == null || !MessageDigest.isEqual(
                    internalSecretBytes, provided.getBytes(StandardCharsets.UTF_8))) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN, "Invalid internal secret");
                return;
            }
            var internalAuth = new UsernamePasswordAuthenticationToken(
                    "INTERNAL_SERVICE", null, List.of(new SimpleGrantedAuthority("ROLE_INTERNAL")));
            SecurityContextHolder.getContext().setAuthentication(internalAuth);
            filterChain.doFilter(request, response);
            return;
        }

        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            try {
                Claims claims = jwtService.parseAuthToken(header.substring(7));
                if (revocationStore.isRevoked(claims.getId())) {
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Token revoked");
                    return;
                }
                RoleType role = RoleType.valueOf(claims.get("role", String.class));
                String restClaim = claims.get("restaurantId", String.class);
                String stationClaim = claims.get("kitchenStationId", String.class);
                var principal = new AuthPrincipal(
                        UUID.fromString(claims.getSubject()),
                        claims.get("username", String.class),
                        role,
                        restClaim != null ? UUID.fromString(restClaim) : null,
                        stationClaim != null ? UUID.fromString(stationClaim) : null);
                var auth = new UsernamePasswordAuthenticationToken(
                        principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + role.name())));
                SecurityContextHolder.getContext().setAuthentication(auth);
            } catch (JwtException | IllegalArgumentException ex) {
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
    }
}
