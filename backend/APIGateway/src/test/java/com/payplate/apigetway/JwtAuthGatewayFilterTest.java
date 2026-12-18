package com.payplate.apigetway;

import static org.junit.jupiter.api.Assertions.*;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

import javax.crypto.SecretKey;

import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;

import com.payplate.apigetway.security.JwtAuthGatewayFilter;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import reactor.core.publisher.Mono;

class JwtAuthGatewayFilterTest {

    private static final String SECRET = "test-jwt-secret-key-at-least-32-bytes-long";
    private final JwtAuthGatewayFilter filter = new JwtAuthGatewayFilter(SECRET);
    private final SecretKey key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
    private final GatewayFilterChain passThrough = exchange -> Mono.empty();

    private String token(String role) {
        return Jwts.builder()
                .subject(UUID.randomUUID().toString())
                .claim("role", role)
                .claim("restaurantId", UUID.randomUUID().toString())
                .claim("type", "AUTH")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60000))
                .signWith(key)
                .compact();
    }

    @Test
    void blocksInternalRoutesAndRequiresAuthForProtectedRoutes() {
        var internalEx = MockServerWebExchange.from(MockServerHttpRequest.get("/internal/v1/sessions/1").build());
        filter.filter(internalEx, passThrough).block();
        assertEquals(HttpStatus.FORBIDDEN, internalEx.getResponse().getStatusCode());

        var unauthEx = MockServerWebExchange.from(MockServerHttpRequest.post("/api/v1/kots").build());
        filter.filter(unauthEx, passThrough).block();
        assertEquals(HttpStatus.UNAUTHORIZED, unauthEx.getResponse().getStatusCode());
    }

    @Test
    void enforcesRoleMatrixAndDefaultDeny() {
        var guestToAdmin = MockServerWebExchange.from(MockServerHttpRequest.get("/api/v1/platform/restaurants")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token("GUEST_TABLE")).build());
        filter.filter(guestToAdmin, passThrough).block();
        assertEquals(HttpStatus.FORBIDDEN, guestToAdmin.getResponse().getStatusCode());

        var guestToKot = MockServerWebExchange.from(MockServerHttpRequest.post("/api/v1/kots")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token("GUEST_TABLE")).build());
        filter.filter(guestToKot, passThrough).block();
        assertNull(guestToKot.getResponse().getStatusCode());
        assertEquals("GUEST_TABLE", guestToKot.getRequest().getHeaders().getFirst("X-User-Role"));
    }
}
