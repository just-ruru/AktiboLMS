package com.aktibolms.backend.security;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private final JwtService jwtService = new JwtService(
            "test-secret-test-secret-test-secret-test-secret-test-secret-test-secret",
            120);

    @Test
    void generateAndParseToken() {
        String token = jwtService.generateToken("student@example.com", "STUDENT", 42L);

        Claims claims = jwtService.parseToken(token);

        assertEquals("student@example.com", claims.getSubject());
        assertEquals("STUDENT", claims.get("role", String.class));
        assertEquals(42, ((Number) claims.get("userId")).intValue());
        assertNotNull(claims.getExpiration());
    }

    @Test
    void rejectTamperedToken() {
        String token = jwtService.generateToken("student@example.com", "STUDENT", 42L);

        assertThrows(io.jsonwebtoken.JwtException.class,
                () -> jwtService.parseToken(token + "tampered"));
    }
}
