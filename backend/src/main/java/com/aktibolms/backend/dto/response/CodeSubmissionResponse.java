package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.CodeSubmission;
import com.aktibolms.backend.entity.CodeSubmissionStatus;
import java.time.LocalDateTime;

/**
 * Response data exposed by the code submission API.
 */
public class CodeSubmissionResponse {
    private Long id;
    private CodeSubmissionStatus status;
    private String stdout;
    private String stderr;
    private Integer exitCode;
    private LocalDateTime submittedAt;
    private String language;
    private boolean passed;

    public CodeSubmissionResponse(CodeSubmission submission) {
        id = submission.getId();
        status = submission.getStatus();
        stdout = submission.getStdout();
        stderr = submission.getStderr();
        exitCode = submission.getExitCode();
        submittedAt = submission.getSubmittedAt();
        language = submission.getLanguage();
        passed = submission.isPassed();
    }

    public Long getId() { return id; }
    public CodeSubmissionStatus getStatus() { return status; }
    public String getStdout() { return stdout; }
    public String getStderr() { return stderr; }
    public Integer getExitCode() { return exitCode; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public String getLanguage() { return language; }
    public boolean isPassed() { return passed; }
}
