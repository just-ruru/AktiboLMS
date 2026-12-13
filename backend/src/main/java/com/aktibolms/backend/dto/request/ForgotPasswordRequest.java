package com.aktibolms.backend.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Validated request data accepted by the forgot password API.
 */
public class ForgotPasswordRequest {
    @NotBlank @Email private String email;
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
}
