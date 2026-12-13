package com.aktibolms.backend.dto.request;

import com.aktibolms.backend.entity.ProgressStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * Validated request data accepted by the progress API.
 */
public class ProgressRequest {
    @NotNull @Positive private Long studentId;
    @NotNull private ProgressStatus status;
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public ProgressStatus getStatus() { return status; }
    public void setStatus(ProgressStatus status) { this.status = status; }
}
