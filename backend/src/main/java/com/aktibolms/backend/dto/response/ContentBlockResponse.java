package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.ContentBlockType;
import com.aktibolms.backend.entity.LessonContentBlock;
import java.time.LocalDateTime;

/**
 * Response data exposed by the content block API.
 */
public class ContentBlockResponse {
    private Long id;
    private Long moduleId;
    private Long lessonId;
    private ContentBlockType blockType;
    private String title;
    private String language;
    private String content;
    private Integer sequenceOrder;
    private boolean published;
    private String expectedOutput;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public ContentBlockResponse(LessonContentBlock block) {
        id = block.getId();
        moduleId = block.getModule().getId();
        lessonId = block.getLesson() == null ? null : block.getLesson().getId();
        blockType = block.getBlockType();
        title = block.getTitle();
        language = block.getLanguage();
        content = block.getContent();
        sequenceOrder = block.getSequenceOrder();
        published = block.isPublished();
        expectedOutput = block.getExpectedOutput();
        createdAt = block.getCreatedAt();
        updatedAt = block.getUpdatedAt();
    }

    public Long getId() { return id; }
    public Long getModuleId() { return moduleId; }
    public Long getLessonId() { return lessonId; }
    public ContentBlockType getBlockType() { return blockType; }
    public String getTitle() { return title; }
    public String getLanguage() { return language; }
    public String getContent() { return content; }
    public Integer getSequenceOrder() { return sequenceOrder; }
    public boolean isPublished() { return published; }
    public String getExpectedOutput() { return expectedOutput; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
