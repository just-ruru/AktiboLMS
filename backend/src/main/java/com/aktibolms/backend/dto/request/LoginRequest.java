package com.aktibolms.backend.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Validated request data accepted by the login API.
 */
public class LoginRequest {
    @NotBlank @Email private String email;
    @NotBlank @Size(min = 6, max = 255) private String password;

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
