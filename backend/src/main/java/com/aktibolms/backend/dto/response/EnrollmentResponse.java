package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.CourseEnrollment;
import com.aktibolms.backend.entity.EnrollmentStatus;
import java.time.LocalDateTime;

/**
 * Response data exposed by the enrollment API.
 */
public class EnrollmentResponse {
    private Long id;
    private Long studentId;
    private Long courseId;
    private Long assignmentId;
    private String section;
    private String instructorName;
    private String semester;
    private String academicYear;
    private EnrollmentStatus status;
    private LocalDateTime enrolledAt;
    private LocalDateTime updatedAt;

    public EnrollmentResponse(CourseEnrollment enrollment) {
        id = enrollment.getId();
        studentId = enrollment.getStudent().getId();
        courseId = enrollment.getCourse().getId();
        if (enrollment.getAssignment() != null) {
            assignmentId = enrollment.getAssignment().getId();
            section = enrollment.getAssignment().getSection();
            instructorName = enrollment.getAssignment().getInstructor().getFirstName()
                    + " " + enrollment.getAssignment().getInstructor().getLastName();
            semester = enrollment.getAssignment().getSemester();
            academicYear = enrollment.getAssignment().getAcademicYear();
        }
        status = enrollment.getStatus();
        enrolledAt = enrollment.getEnrolledAt();
        updatedAt = enrollment.getUpdatedAt();
    }

    public Long getId() { return id; }
    public Long getStudentId() { return studentId; }
    public Long getCourseId() { return courseId; }
    public Long getAssignmentId() { return assignmentId; }
    public String getSection() { return section; }
    public String getInstructorName() { return instructorName; }
    public String getSemester() { return semester; }
    public String getAcademicYear() { return academicYear; }
    public EnrollmentStatus getStatus() { return status; }
    public LocalDateTime getEnrolledAt() { return enrolledAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
