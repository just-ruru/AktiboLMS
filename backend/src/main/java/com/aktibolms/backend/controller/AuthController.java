package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.ForgotPasswordRequest;
import com.aktibolms.backend.dto.request.ChangePasswordRequest;
import com.aktibolms.backend.dto.request.LoginRequest;
import com.aktibolms.backend.dto.request.ResetPasswordRequest;
import com.aktibolms.backend.dto.response.AuthResponse;
import com.aktibolms.backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;

import java.util.Map;

/**
 * REST endpoints for auth; application services perform the use cases, and security rules enforce access control.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * Authenticates the supplied credentials and returns an access token. Via <code>POST /api/auth/login</code>.
     */
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    /**
     * Changes the authenticated account password after verifying the current password. Via <code>POST
     * /api/auth/change-password</code>.
     */
    @PostMapping("/change-password")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, String>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request, Authentication authentication) {
        String role = authentication.getAuthorities().stream()
                .map(authority -> authority.getAuthority())
                .filter(authority -> authority.equals("ROLE_STUDENT") || authority.equals("ROLE_INSTRUCTOR"))
                .map(authority -> authority.substring("ROLE_".length()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("A student or instructor session is required"));
        return ResponseEntity.ok(authService.changePassword(authentication.getName(), role, request));
    }

    /**
     * Starts password recovery without revealing whether the email is registered. Via <code>POST
     * /api/auth/forgot-password</code>.
     */
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return ResponseEntity.ok(authService.forgotPassword(request));
    }

    /**
     * Resets the account password using the supplied recovery token. Via <code>POST /api/auth/reset-password</code>.
     */
    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return ResponseEntity.ok(authService.resetPassword(request));
    }
}
