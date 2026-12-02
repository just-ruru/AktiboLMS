package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.Quiz;
import java.time.LocalDateTime;

public class QuizResponse {
    private Long id;
    private Long moduleId;
    private String title;
    private String questionsJson;
    private Integer passingScore;
    private boolean published;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public QuizResponse(Quiz quiz) {
        id = quiz.getId();
        moduleId = quiz.getModule().getId();
        title = quiz.getTitle();
        questionsJson = quiz.getQuestionsJson();
        passingScore = quiz.getPassingScore();
        published = quiz.isPublished();
        createdAt = quiz.getCreatedAt();
        updatedAt = quiz.getUpdatedAt();
    }

    public Long getId() { return id; }
    public Long getModuleId() { return moduleId; }
    public String getTitle() { return title; }
    public String getQuestionsJson() { return questionsJson; }
    public Integer getPassingScore() { return passingScore; }
    public boolean isPublished() { return published; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
