package com.aktibolms.backend.dto.request;

import com.aktibolms.backend.entity.ContentBlockType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class ContentBlockRequest {
    @NotNull private ContentBlockType blockType;
    @Size(max = 200) private String title;
    @NotBlank private String content;
    @NotNull @Positive private Integer sequenceOrder;
    private boolean published;

    public ContentBlockType getBlockType() { return blockType; }
    public void setBlockType(ContentBlockType blockType) { this.blockType = blockType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public Integer getSequenceOrder() { return sequenceOrder; }
    public void setSequenceOrder(Integer sequenceOrder) { this.sequenceOrder = sequenceOrder; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
}
