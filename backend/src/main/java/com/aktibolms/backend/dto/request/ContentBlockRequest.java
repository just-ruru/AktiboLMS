package com.aktibolms.backend.dto.request;

import com.aktibolms.backend.entity.ContentBlockType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Validated request data accepted by the content block API.
 */
public class ContentBlockRequest {
    @NotNull private ContentBlockType blockType;
    @Size(max = 200) private String title;
    @Pattern(regexp = "(?i)javascript|python|java|cpp")
    private String language;
    @NotBlank private String content;
    @NotNull @Positive private Integer sequenceOrder;
    private Long lessonId;
    private boolean published;
    private String expectedOutput;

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
    public Long getLessonId() { return lessonId; }
    public void setLessonId(Long lessonId) { this.lessonId = lessonId; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public String getExpectedOutput() { return expectedOutput; }
    public void setExpectedOutput(String expectedOutput) { this.expectedOutput = expectedOutput; }
}
