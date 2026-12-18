package com.payplate.apigetway.security;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Deque;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import reactor.core.publisher.Mono;

@Component
public class JwtAuthGatewayFilter implements GlobalFilter, Ordered {

    private static final Set<String> STAFF_ALL = Set.of("COUNTER_MANAGER", "WAITER", "KOT_KITCHEN");
    private static final Set<String> FLOOR_ROLES = Set.of("COUNTER_MANAGER", "WAITER");
    private static final Set<String> KOT_UPDATE_ROLES = Set.of("COUNTER_MANAGER", "WAITER", "KOT_KITCHEN");
    private static final Set<String> ORDER_ROLES = Set.of("GUEST_TABLE", "WAITER", "COUNTER_MANAGER");
    private static final Set<String> AUTH_ROLES = Set.of("SYSTEM_ADMIN", "COUNTER_MANAGER", "WAITER", "KOT_KITCHEN", "GUEST_TABLE");
    private static final int QR_MAX_RPM = 60;

    private final SecretKey signingKey;
    private final Map<String, Deque<Long>> qrRateBuckets = new ConcurrentHashMap<>();

    public JwtAuthGatewayFilter(@Value("${jwt.secret}") String secret) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("jwt.secret must be at least 32 bytes");
        }
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public int getOrder() {
        return -100;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        HttpMethod method = request.getMethod();
        String path = request.getURI().getPath();

        if (path.startsWith("/internal/")) {
            return reject(exchange, HttpStatus.FORBIDDEN);
        }

        if (path.startsWith("/api/v1/public/qr/") && isRateLimited(clientKey(request))) {
            return reject(exchange, HttpStatus.TOO_MANY_REQUESTS);
        }

        if (HttpMethod.OPTIONS.equals(method) || isPublicRoute(method, path)) {
            return chain.filter(exchange);
        }

        String token = extractToken(request, path);
        if (token == null) {
            return reject(exchange, HttpStatus.UNAUTHORIZED);
        }

        Claims claims;
        try {
            claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            if (!"AUTH".equals(claims.get("type", String.class))) {
                return reject(exchange, HttpStatus.UNAUTHORIZED);
            }
        } catch (JwtException | IllegalArgumentException ex) {
            return reject(exchange, HttpStatus.UNAUTHORIZED);
        }

        String role = claims.get("role", String.class);
        if (role == null || !isRoleAuthorized(method, path, role)) {
            return reject(exchange, HttpStatus.FORBIDDEN);
        }

        ServerHttpRequest mutated = request.mutate()
                .headers(h -> {
                    h.remove("X-Internal-Secret");
                    h.remove("X-User-Id");
                    h.remove("X-User-Role");
                    h.remove("X-Restaurant-Id");
                    h.remove("X-Table-Session-Id");
                    if (claims.getSubject() != null) h.add("X-User-Id", claims.getSubject());
                    h.add("X-User-Role", role);
                    String restId = claims.get("restaurantId", String.class);
                    if (restId != null) h.add("X-Restaurant-Id", restId);
                    String sessionId = claims.get("tableSessionId", String.class);
                    if (sessionId != null) h.add("X-Table-Session-Id", sessionId);
                })
                .build();

        return chain.filter(exchange.mutate().request(mutated).build());
    }

    private String extractToken(ServerHttpRequest request, String path) {
        String header = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        if (path.equals("/api/v1/kots/stream")) {
            return request.getQueryParams().getFirst("token");
        }
        return null;
    }

    private boolean isPublicRoute(HttpMethod method, String path) {
        if (HttpMethod.GET.equals(method) && (path.equals("/actuator/health")
                || path.startsWith("/images/")
                || path.startsWith("/api/v1/public/menu/"))) {
            return true;
        }
        if (HttpMethod.POST.equals(method) && (path.equals("/api/v1/auth/login")
                || path.equals("/api/v1/auth/logout")
                || path.startsWith("/api/v1/public/qr/"))) {
            return true;
        }
        return false;
    }

    private boolean isRoleAuthorized(HttpMethod method, String path, String role) {
        if (path.startsWith("/api/v1/platform/")) {
            return "SYSTEM_ADMIN".equals(role);
        }
        if (path.equals("/api/v1/auth/me") || path.equals("/api/v1/auth/change-password")) {
            return AUTH_ROLES.contains(role);
        }
        if (path.startsWith("/api/v1/staff")
                || path.startsWith("/api/v1/restaurant/manage/")
                || path.startsWith("/api/v1/menu/manage/")
                || path.startsWith("/api/v1/feedbacks/manage")
                || path.startsWith("/api/v1/billing/counter/")
                || path.endsWith("/settle-counter")) {
            return "COUNTER_MANAGER".equals(role);
        }
        if (path.equals("/api/v1/restaurant/stations") || path.equals("/api/v1/menu/catalog")) {
            return STAFF_ALL.contains(role);
        }
        if (path.startsWith("/api/v1/tables/")) {
            return FLOOR_ROLES.contains(role);
        }
        if (path.startsWith("/api/v1/discounts")) {
            return HttpMethod.GET.equals(method) ? FLOOR_ROLES.contains(role) : "COUNTER_MANAGER".equals(role);
        }
        if (path.equals("/api/v1/kots") && HttpMethod.POST.equals(method)) {
            return ORDER_ROLES.contains(role);
        }
        if (path.startsWith("/api/v1/kots/session/") && HttpMethod.GET.equals(method)) {
            return ORDER_ROLES.contains(role);
        }
        if (path.equals("/api/v1/kots/kitchen") || path.matches("/api/v1/kots/[^/]+/status")) {
            return KOT_UPDATE_ROLES.contains(role);
        }
        if (path.equals("/api/v1/kots/stream")) {
            return KOT_UPDATE_ROLES.contains(role) || "GUEST_TABLE".equals(role);
        }
        if (path.matches("/api/v1/billing/sessions/[^/]+/(finish|pay-online)")
                || (HttpMethod.GET.equals(method) && path.matches("/api/v1/billing/sessions/[^/]+"))) {
            return ORDER_ROLES.contains(role);
        }
        if (path.matches("/api/v1/billing/sessions/[^/]+/pay-at-counter")) {
            return "GUEST_TABLE".equals(role) || "WAITER".equals(role);
        }
        if (path.equals("/api/v1/public/feedbacks") && HttpMethod.POST.equals(method)) {
            return "GUEST_TABLE".equals(role);
        }
        return false;
    }

    private boolean isRateLimited(String key) {
        long now = Instant.now().getEpochSecond();
        Deque<Long> bucket = qrRateBuckets.computeIfAbsent(key, k -> new ConcurrentLinkedDeque<>());
        while (!bucket.isEmpty() && now - bucket.peekFirst() >= 60) {
            bucket.pollFirst();
        }
        if (bucket.size() >= QR_MAX_RPM) return true;
        bucket.addLast(now);
        return false;
    }

    private String clientKey(ServerHttpRequest req) {
        String forwarded = req.getHeaders().getFirst("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) return forwarded.split(",")[0].trim();
        return req.getRemoteAddress() != null ? req.getRemoteAddress().getAddress().getHostAddress() : "unknown";
    }

    private Mono<Void> reject(ServerWebExchange exchange, HttpStatus status) {
        exchange.getResponse().setStatusCode(status);
        return exchange.getResponse().setComplete();
    }
}
