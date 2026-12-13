package com.aktibolms.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * JPA entity representing lesson content block state and its persistence relationships.
 */
@Entity
@Table(name = "lesson_content_blocks", uniqueConstraints = {
    @UniqueConstraint(
        name = "uk_content_lesson_sequence",
        columnNames = {"module_id", "lesson_id", "sequence_order"})
})

public class LessonContentBlock {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "module_id", nullable = false)
    private CourseModule module;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lesson_id")
    private Lesson lesson;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ContentBlockType blockType;
    @Column(length = 200)
    private String title;
    @Column(length = 20)
    private String language = "javascript";
    @Lob @Column(nullable = false, columnDefinition = "TEXT")
    private String content;
    @Column(name = "sequence_order", nullable = false)
    private Integer sequenceOrder;
    @Column(nullable = false)
    private boolean published;
    @Lob @Column(columnDefinition = "TEXT")
    private String expectedOutput;
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }
    @PreUpdate protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public CourseModule getModule() { return module; }
    public void setModule(CourseModule module) { this.module = module; }
    public Lesson getLesson() { return lesson; }
    public void setLesson(Lesson lesson) { this.lesson = lesson; }
    public ContentBlockType getBlockType() { return blockType; }
    public void setBlockType(ContentBlockType blockType) { this.blockType = blockType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public Integer getSequenceOrder() { return sequenceOrder; }
    public void setSequenceOrder(Integer sequenceOrder) { this.sequenceOrder = sequenceOrder; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public String getExpectedOutput() { return expectedOutput; }
    public void setExpectedOutput(String expectedOutput) { this.expectedOutput = expectedOutput; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
