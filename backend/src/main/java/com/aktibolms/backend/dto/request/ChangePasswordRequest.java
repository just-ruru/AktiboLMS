package com.aktibolms.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Validated request data accepted by the change password API.
 */
public class ChangePasswordRequest {
    @NotBlank
    @Size(max = 255)
    private String currentPassword;

    @NotBlank
    @Size(min = 6, max = 255)
    private String newPassword;

    public String getCurrentPassword() { return currentPassword; }
    public void setCurrentPassword(String currentPassword) { this.currentPassword = currentPassword; }
    public String getNewPassword() { return newPassword; }
    public void setNewPassword(String newPassword) { this.newPassword = newPassword; }
}
