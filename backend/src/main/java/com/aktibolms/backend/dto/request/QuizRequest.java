package com.aktibolms.backend.dto.request;

import jakarta.validation.constraints.*;

/**
 * Validated request data accepted by the quiz API.
 */
public class QuizRequest {
    @NotBlank @Size(max = 200) private String title;
    @NotBlank private String questionsJson;
    @NotNull @Positive private Integer passingScore;
    @Positive private Integer sequenceOrder;
    private Long lessonId;
    private boolean published;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getQuestionsJson() { return questionsJson; }
    public void setQuestionsJson(String questionsJson) { this.questionsJson = questionsJson; }
    public Integer getPassingScore() { return passingScore; }
    public void setPassingScore(Integer passingScore) { this.passingScore = passingScore; }
    public Integer getSequenceOrder() { return sequenceOrder; }
    public void setSequenceOrder(Integer sequenceOrder) { this.sequenceOrder = sequenceOrder; }
    public Long getLessonId() { return lessonId; }
    public void setLessonId(Long lessonId) { this.lessonId = lessonId; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
}
