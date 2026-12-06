package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.Lesson;
import com.aktibolms.backend.entity.LessonAccessOverride;

import java.time.LocalDateTime;

public class LessonResponse {
    private Long id;
    private Long moduleId;
    private String title;
    private String description;
    private Integer sequenceOrder;
    private LessonAccessOverride accessOverride;
    private boolean locked;
    private boolean published;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public LessonResponse(Lesson lesson) {
        this(lesson, lesson.getAccessOverride() == LessonAccessOverride.LOCKED);
    }

    public LessonResponse(Lesson lesson, boolean locked) {
        id = lesson.getId();
        moduleId = lesson.getModule().getId();
        title = lesson.getTitle();
        description = lesson.getDescription();
        sequenceOrder = lesson.getSequenceOrder();
        accessOverride = lesson.getAccessOverride();
        this.locked = locked;
        published = lesson.isPublished();
        createdAt = lesson.getCreatedAt();
        updatedAt = lesson.getUpdatedAt();
    }

    public Long getId() { return id; }
    public Long getModuleId() { return moduleId; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public Integer getSequenceOrder() { return sequenceOrder; }
    public LessonAccessOverride getAccessOverride() { return accessOverride; }
    public boolean isLocked() { return locked; }
    public boolean isPublished() { return published; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
