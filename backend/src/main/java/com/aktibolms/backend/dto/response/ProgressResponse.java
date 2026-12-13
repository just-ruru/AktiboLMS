package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.ProgressStatus;
import com.aktibolms.backend.entity.StudentProgress;
import java.time.LocalDateTime;

/**
 * Response data exposed by the progress API.
 */
public class ProgressResponse {
    private Long id;
    private Long studentId;
    private Long courseId;
    private Long moduleId;
    private ProgressStatus status;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private LocalDateTime updatedAt;

    public ProgressResponse(StudentProgress progress) {
        id = progress.getId();
        studentId = progress.getStudent().getId();
        courseId = progress.getModule().getCourse().getId();
        moduleId = progress.getModule().getId();
        status = progress.getStatus();
        startedAt = progress.getStartedAt();
        completedAt = progress.getCompletedAt();
        updatedAt = progress.getUpdatedAt();
    }

    public Long getId() { return id; }
    public Long getStudentId() { return studentId; }
    public Long getCourseId() { return courseId; }
    public Long getModuleId() { return moduleId; }
    public ProgressStatus getStatus() { return status; }
    public LocalDateTime getStartedAt() { return startedAt; }
    public LocalDateTime getCompletedAt() { return completedAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
