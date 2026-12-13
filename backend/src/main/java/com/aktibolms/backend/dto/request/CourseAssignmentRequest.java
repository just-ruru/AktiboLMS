package com.aktibolms.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Positive;

/**
 * Validated request data accepted by the course assignment API.
 */
public class CourseAssignmentRequest {

    @Positive
    private Long instructorId;

    @NotBlank
    @Size(max = 50)
    private String semester;

    @NotBlank
    @Size(max = 20)
    private String academicYear;

    @NotBlank
    @Size(max = 50)
    private String section;

    public Long getInstructorId() { return instructorId; }
    public void setInstructorId(Long instructorId) { this.instructorId = instructorId; }

    public String getSemester() { return semester; }
    public void setSemester(String semester) { this.semester = semester; }

    public String getAcademicYear() { return academicYear; }
    public void setAcademicYear(String academicYear) { this.academicYear = academicYear; }

    public String getSection() { return section; }
    public void setSection(String section) { this.section = section; }

}
