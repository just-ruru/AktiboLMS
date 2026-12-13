package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.QuizAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;

/**
 * Spring Data repository for quiz attempt; derived queries define the persistence lookup contract.
 */
public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {
    /**
     * Finds records matching student ID. Ordered by submitted at descending.
     */
    List<QuizAttempt> findByStudentIdOrderBySubmittedAtDesc(Long studentId);
    /**
     * Finds records matching quiz ID. Ordered by submitted at descending.
     */
    List<QuizAttempt> findByQuizIdOrderBySubmittedAtDesc(Long quizId);
    /**
     * Finds records matching quiz ID among the supplied values.
     */
    List<QuizAttempt> findByQuizIdIn(Collection<Long> quizIds);
    /**
     * Checks whether a record matches student ID and quiz ID and passed.
     */
    boolean existsByStudentIdAndQuizIdAndPassedTrue(Long studentId, Long quizId);
    /**
     * Finds records matching student ID and quiz ID in and passed.
     */
    List<QuizAttempt> findByStudentIdAndQuizIdInAndPassedTrue(Long studentId, Collection<Long> quizIds);

    /**
     * Deletes records matching quiz ID.
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM QuizAttempt q WHERE q.quiz.id = ?1")
    void deleteByQuizId(Long quizId);
}
