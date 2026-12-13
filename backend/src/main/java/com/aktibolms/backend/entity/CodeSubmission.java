package com.aktibolms.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * JPA entity representing code submission state and its persistence relationships.
 */
@Entity
@Table(name = "code_submissions")
public class CodeSubmission {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "module_id", nullable = false)
    private CourseModule module;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "activity_block_id")
    private LessonContentBlock activityBlock;
    @Column(nullable = false, length = 50)
    private String language;
    @Lob @Column(nullable = false, columnDefinition = "TEXT")
    private String sourceCode;
    @Lob @Column(columnDefinition = "TEXT")
    private String stdout;
    @Lob @Column(columnDefinition = "TEXT")
    private String stderr;
    @Column
    private Integer exitCode;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CodeSubmissionStatus status = CodeSubmissionStatus.QUEUED;
    @Column(nullable = false, updatable = false)
    private LocalDateTime submittedAt;
    @Column(nullable = false)
    private boolean passed;

    @PrePersist protected void onCreate() { submittedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public Student getStudent() { return student; }
    public void setStudent(Student student) { this.student = student; }
    public CourseModule getModule() { return module; }
    public void setModule(CourseModule module) { this.module = module; }
    public LessonContentBlock getActivityBlock() { return activityBlock; }
    public void setActivityBlock(LessonContentBlock activityBlock) { this.activityBlock = activityBlock; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getSourceCode() { return sourceCode; }
    public void setSourceCode(String sourceCode) { this.sourceCode = sourceCode; }
    public String getStdout() { return stdout; }
    public void setStdout(String stdout) { this.stdout = stdout; }
    public String getStderr() { return stderr; }
    public void setStderr(String stderr) { this.stderr = stderr; }
    public Integer getExitCode() { return exitCode; }
    public void setExitCode(Integer exitCode) { this.exitCode = exitCode; }
    public CodeSubmissionStatus getStatus() { return status; }
    public void setStatus(CodeSubmissionStatus status) { this.status = status; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public boolean isPassed() { return passed; }
    public void setPassed(boolean passed) { this.passed = passed; }
}
