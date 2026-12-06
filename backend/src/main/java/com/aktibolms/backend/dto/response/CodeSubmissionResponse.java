package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.CodeSubmission;
import com.aktibolms.backend.entity.CodeSubmissionStatus;
import java.time.LocalDateTime;

public class CodeSubmissionResponse {
    private Long id;
    private Long studentId;
    private Long moduleId;
    private Long activityBlockId;
    private String language;
    private String sourceCode;
    private String stdout;
    private String stderr;
    private Integer exitCode;
    private CodeSubmissionStatus status;
    private LocalDateTime submittedAt;

    public CodeSubmissionResponse(CodeSubmission submission) {
        id = submission.getId();
        studentId = submission.getStudent().getId();
        moduleId = submission.getModule().getId();
        activityBlockId = submission.getActivityBlock() == null
                ? null : submission.getActivityBlock().getId();
        language = submission.getLanguage();
        sourceCode = submission.getSourceCode();
        stdout = submission.getStdout();
        stderr = submission.getStderr();
        exitCode = submission.getExitCode();
        status = submission.getStatus();
        submittedAt = submission.getSubmittedAt();
    }

    public Long getId() { return id; }
    public Long getStudentId() { return studentId; }
    public Long getModuleId() { return moduleId; }
    public Long getActivityBlockId() { return activityBlockId; }
    public String getLanguage() { return language; }
    public String getSourceCode() { return sourceCode; }
    public String getStdout() { return stdout; }
    public String getStderr() { return stderr; }
    public Integer getExitCode() { return exitCode; }
    public CodeSubmissionStatus getStatus() { return status; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
}
