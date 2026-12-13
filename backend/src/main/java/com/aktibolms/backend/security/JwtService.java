package com.aktibolms.backend.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.Claims;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Locale;

/**
 * Creates and verifies signed JWTs; production secrets must be unique random values of at least 32 bytes.
 */
@Service
public class JwtService {
    private final SecretKey key;
    private final long expirationMinutes;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-minutes:120}") long expirationMinutes) {
        byte[] secretBytes = secret == null ? new byte[0] : secret.getBytes(StandardCharsets.UTF_8);
        String normalizedSecret = secret == null ? "" : secret.toLowerCase(Locale.ROOT);
        if (secretBytes.length < 32
                || normalizedSecret.startsWith("replace-with-")
                || normalizedSecret.startsWith("change-this-")) {
            throw new IllegalStateException(
                    "Configure app.jwt.secret with a unique random value of at least 32 bytes.");
        }

        this.key = Keys.hmacShaKeyFor(secretBytes);
        this.expirationMinutes = expirationMinutes;
    }

    /**
     * Creates a signed bearer token with subject, role, user ID, issue time, and configured expiry.
     */
    public String generateToken(String subject, String role, Long userId) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(subject)
                .claim("role", role)
                .claim("userId", userId)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(expirationMinutes * 60)))
                .signWith(key)
                .compact();
    }

    /**
     * Verifies the token signature and returns its claims; invalid or expired tokens are rejected.
     */
    public Claims parseToken(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
