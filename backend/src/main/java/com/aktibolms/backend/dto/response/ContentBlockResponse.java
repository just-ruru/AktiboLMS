package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.ContentBlockType;
import com.aktibolms.backend.entity.LessonContentBlock;
import java.time.LocalDateTime;

public class ContentBlockResponse {
    private Long id;
    private Long moduleId;
    private ContentBlockType blockType;
    private String title;
    private String content;
    private Integer sequenceOrder;
    private boolean published;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public ContentBlockResponse(LessonContentBlock block) {
        id = block.getId();
        moduleId = block.getModule().getId();
        blockType = block.getBlockType();
        title = block.getTitle();
        content = block.getContent();
        sequenceOrder = block.getSequenceOrder();
        published = block.isPublished();
        createdAt = block.getCreatedAt();
        updatedAt = block.getUpdatedAt();
    }

    public Long getId() { return id; }
    public Long getModuleId() { return moduleId; }
    public ContentBlockType getBlockType() { return blockType; }
    public String getTitle() { return title; }
    public String getContent() { return content; }
    public Integer getSequenceOrder() { return sequenceOrder; }
    public boolean isPublished() { return published; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
