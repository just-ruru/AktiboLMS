package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.QuizAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {
    List<QuizAttempt> findByStudentIdOrderBySubmittedAtDesc(Long studentId);
    List<QuizAttempt> findByQuizIdOrderBySubmittedAtDesc(Long quizId);
    boolean existsByStudentIdAndQuizIdAndPassedTrue(Long studentId, Long quizId);
}
