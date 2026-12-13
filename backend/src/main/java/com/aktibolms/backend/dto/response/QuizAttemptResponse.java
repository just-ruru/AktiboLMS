package com.aktibolms.backend.dto.response;

import com.aktibolms.backend.entity.QuizAttempt;
import java.time.LocalDateTime;

/**
 * Response data exposed by the quiz attempt API.
 */
public class QuizAttemptResponse {
    private Long attemptId;
    private Long quizId;
    private String quizTitle;
    private Integer score;
    private Integer totalQuestions;
    private boolean passed;
    private LocalDateTime submittedAt;

    public QuizAttemptResponse(QuizAttempt attempt) {
        this.attemptId = attempt.getId();
        this.quizId = attempt.getQuiz().getId();
        this.quizTitle = attempt.getQuiz().getTitle();
        this.score = attempt.getScore();
        this.totalQuestions = attempt.getTotalQuestions();
        this.passed = attempt.isPassed();
        this.submittedAt = attempt.getSubmittedAt();
    }

    public Long getAttemptId() { return attemptId; }
    public Long getQuizId() { return quizId; }
    public String getQuizTitle() { return quizTitle; }
    public Integer getScore() { return score; }
    public Integer getTotalQuestions() { return totalQuestions; }
    public boolean isPassed() { return passed; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
}