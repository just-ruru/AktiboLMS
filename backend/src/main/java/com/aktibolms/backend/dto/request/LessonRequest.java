package com.aktibolms.backend.dto.request;

import com.aktibolms.backend.entity.LessonAccessOverride;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class LessonRequest {
    @NotBlank
    @Size(max = 200)
    private String title;

    @Size(max = 2000)
    private String description;

    @NotNull
    @Positive
    private Integer sequenceOrder;

    private LessonAccessOverride accessOverride;
    private boolean published;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Integer getSequenceOrder() { return sequenceOrder; }
    public void setSequenceOrder(Integer sequenceOrder) { this.sequenceOrder = sequenceOrder; }
    public LessonAccessOverride getAccessOverride() { return accessOverride; }
    public void setAccessOverride(LessonAccessOverride accessOverride) { this.accessOverride = accessOverride; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
}
