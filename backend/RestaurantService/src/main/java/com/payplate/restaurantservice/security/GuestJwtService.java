package com.payplate.restaurantservice.security;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.payplate.restaurantservice.entity.TableSession;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Service
public class GuestJwtService {

    private final SecretKey signingKey;
    private final long guestExpirationMs;

    public GuestJwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.guest-expiration-ms:43200000}") long guestExpirationMs) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("jwt.secret must be at least 32 bytes");
        }
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.guestExpirationMs = guestExpirationMs;
    }

    public String generateGuestTableToken(TableSession session) {
        Date now = new Date();
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .subject(session.getId().toString())
                .claim("username", "Table " + session.getTableCodeSnapshot())
                .claim("role", "GUEST_TABLE")
                .claim("restaurantId", session.getRestaurantId().toString())
                .claim("tableId", session.getTableId().toString())
                .claim("tableSessionId", session.getId().toString())
                .claim("tableCode", session.getTableCodeSnapshot())
                .claim("type", "AUTH")
                .issuedAt(now)
                .expiration(new Date(now.getTime() + guestExpirationMs))
                .signWith(signingKey)
                .compact();
    }

    public Claims parseAuthToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        if (!"AUTH".equals(claims.get("type", String.class))) {
            throw new JwtException("Invalid token type");
        }
        return claims;
    }
}
