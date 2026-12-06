package com.aktibolms.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class CodeSubmissionRequest {
    @NotNull @Positive private Long studentId;
    @NotBlank @Size(max = 50) private String language;
    @NotBlank private String sourceCode;
    private String stdin = "";
    private Long activityBlockId;

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getSourceCode() { return sourceCode; }
    public void setSourceCode(String sourceCode) { this.sourceCode = sourceCode; }
    public String getStdin() { return stdin; }
    public void setStdin(String stdin) { this.stdin = stdin; }
    public Long getActivityBlockId() { return activityBlockId; }
    public void setActivityBlockId(Long activityBlockId) { this.activityBlockId = activityBlockId; }
}
