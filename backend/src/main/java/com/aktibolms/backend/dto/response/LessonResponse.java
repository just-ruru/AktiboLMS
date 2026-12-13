package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.Lesson;

import java.time.LocalDateTime;

/**
 * Response data exposed by the lesson API.
 */
public class LessonResponse {
    private Long id;
    private Long moduleId;
    private String title;
    private String description;
    private Integer sequenceOrder;
    private boolean published;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public LessonResponse(Lesson lesson) {
        id = lesson.getId();
        moduleId = lesson.getModule().getId();
        title = lesson.getTitle();
        description = lesson.getDescription();
        sequenceOrder = lesson.getSequenceOrder();
        published = lesson.isPublished();
        createdAt = lesson.getCreatedAt();
        updatedAt = lesson.getUpdatedAt();
    }

    public Long getId() { return id; }
    public Long getModuleId() { return moduleId; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public Integer getSequenceOrder() { return sequenceOrder; }
    public boolean isPublished() { return published; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
