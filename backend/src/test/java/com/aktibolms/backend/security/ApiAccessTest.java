package com.aktibolms.backend.security;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ApiAccessTest {

    private final ApiAccess apiAccess = new ApiAccess();

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void studentCanOwnOnlyMatchingUserId() {
        Claims claims = mock(Claims.class);
        when(claims.get("userId")).thenReturn(42L);
        setAuthentication("student@example.com", "ROLE_STUDENT", claims);

        assertTrue(apiAccess.ownsUser(42L));
        assertFalse(apiAccess.ownsUser(43L));
        assertTrue(apiAccess.isStudent());
        assertFalse(apiAccess.isInstructor());
    }

    @Test
    void anonymousCannotOwnResource() {
        SecurityContextHolder.clearContext();

        assertFalse(apiAccess.ownsUser(42L));
    }

    private void setAuthentication(String subject, String role, Claims claims) {
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(
                        subject,
                        null,
                        List.of(new SimpleGrantedAuthority(role)));
        authentication.setDetails(claims);
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
