package com.aktibolms.backend.security;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Tests for jwt service, covering its externally observable behavior.
 */
class JwtServiceTest {

    private final JwtService jwtService = new JwtService(
            "test-secret-test-secret-test-secret-test-secret-test-secret-test-secret",
            120);

    /**
     * Verifies generate and parse token.
     */
    @Test
    void generateAndParseToken() {
        String token = jwtService.generateToken("student@example.com", "STUDENT", 42L);

        Claims claims = jwtService.parseToken(token);

        assertEquals("student@example.com", claims.getSubject());
        assertEquals("STUDENT", claims.get("role", String.class));
        assertEquals(42, ((Number) claims.get("userId")).intValue());
        assertNotNull(claims.getExpiration());
    }

    /**
     * Verifies reject tampered token.
     */
    @Test
    void rejectTamperedToken() {
        String token = jwtService.generateToken("student@example.com", "STUDENT", 42L);

        assertThrows(io.jsonwebtoken.JwtException.class,
                () -> jwtService.parseToken(token + "tampered"));
    }

    /**
     * Verifies reject placeholder secret.
     */
    @Test
    void rejectPlaceholderSecret() {
        assertThrows(IllegalStateException.class,
                () -> new JwtService("replace-with-at-least-64-random-characters-for-production", 120));
    }

    /**
     * Verifies reject secret shorter than thirty two bytes.
     */
    @Test
    void rejectSecretShorterThanThirtyTwoBytes() {
        assertThrows(IllegalStateException.class, () -> new JwtService("too-short-secret", 120));
    }
}
