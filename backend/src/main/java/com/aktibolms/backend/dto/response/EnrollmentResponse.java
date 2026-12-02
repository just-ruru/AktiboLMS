package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.CourseEnrollment;
import com.aktibolms.backend.entity.EnrollmentStatus;
import java.time.LocalDateTime;

public class EnrollmentResponse {
    private Long id;
    private Long studentId;
    private Long courseId;
    private EnrollmentStatus status;
    private LocalDateTime enrolledAt;
    private LocalDateTime updatedAt;

    public EnrollmentResponse(CourseEnrollment enrollment) {
        id = enrollment.getId();
        studentId = enrollment.getStudent().getId();
        courseId = enrollment.getCourse().getId();
        status = enrollment.getStatus();
        enrolledAt = enrollment.getEnrolledAt();
        updatedAt = enrollment.getUpdatedAt();
    }

    public Long getId() { return id; }
    public Long getStudentId() { return studentId; }
    public Long getCourseId() { return courseId; }
    public EnrollmentStatus getStatus() { return status; }
    public LocalDateTime getEnrolledAt() { return enrolledAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
