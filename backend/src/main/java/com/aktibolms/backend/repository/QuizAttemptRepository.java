package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.QuizAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {
    List<QuizAttempt> findByStudentIdOrderBySubmittedAtDesc(Long studentId);
    List<QuizAttempt> findByQuizIdOrderBySubmittedAtDesc(Long quizId);
    List<QuizAttempt> findByQuizIdIn(Collection<Long> quizIds);
    boolean existsByStudentIdAndQuizIdAndPassedTrue(Long studentId, Long quizId);
    List<QuizAttempt> findByStudentIdAndQuizIdInAndPassedTrue(Long studentId, Collection<Long> quizIds);

    @Modifying
    @Transactional
    @Query("DELETE FROM QuizAttempt q WHERE q.quiz.id = ?1")
    void deleteByQuizId(Long quizId);
}
