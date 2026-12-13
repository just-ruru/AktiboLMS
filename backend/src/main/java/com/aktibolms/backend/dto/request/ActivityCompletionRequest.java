package com.aktibolms.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * Validated request data accepted by the activity completion API.
 */
public class ActivityCompletionRequest {
    @NotNull @Positive
    private Long studentId;

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
}
