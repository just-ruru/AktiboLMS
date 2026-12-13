package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.Quiz;
import java.time.LocalDateTime;

/**
 * Response data exposed by the quiz API.
 */
public class QuizResponse {
    private Long id;
    private Long moduleId;
    private Long lessonId;
    private String title;
    private String questionsJson;
    private Integer passingScore;
    private Integer sequenceOrder;
    private boolean published;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public QuizResponse(Quiz quiz) {
        id = quiz.getId();
        moduleId = quiz.getModule().getId();
        lessonId = quiz.getLesson() == null ? null : quiz.getLesson().getId();
        title = quiz.getTitle();
        questionsJson = quiz.getQuestionsJson();
        passingScore = quiz.getPassingScore();
        sequenceOrder = quiz.getSequenceOrder();
        published = quiz.isPublished();
        createdAt = quiz.getCreatedAt();
        updatedAt = quiz.getUpdatedAt();
    }

    public Long getId() { return id; }
    public Long getModuleId() { return moduleId; }
    public Long getLessonId() { return lessonId; }
    public String getTitle() { return title; }
    public String getQuestionsJson() { return questionsJson; }
    public void setQuestionsJson(String questionsJson) { this.questionsJson = questionsJson; }
    public Integer getPassingScore() { return passingScore; }
    public Integer getSequenceOrder() { return sequenceOrder; }
    public boolean isPublished() { return published; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
