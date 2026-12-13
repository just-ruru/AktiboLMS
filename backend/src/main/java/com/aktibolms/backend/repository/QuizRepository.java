package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.Quiz;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

/**
 * Spring Data repository for quiz; derived queries define the persistence lookup contract.
 */
public interface QuizRepository extends JpaRepository<Quiz, Long> {
    /**
     * Finds records matching module ID and lesson is null and published. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByModuleIdAndLessonIsNullAndPublishedTrueOrderBySequenceOrderAsc(Long moduleId);
    /**
     * Finds records matching module ID. Ordered by created at ascending.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByModuleIdOrderByCreatedAtAsc(Long moduleId);
    /**
     * Finds records matching module ID and lesson is null. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByModuleIdAndLessonIsNullOrderBySequenceOrderAsc(Long moduleId);
    /**
     * Finds records matching lesson ID and published. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(Long lessonId);
    /**
     * Finds records matching lesson ID. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByLessonIdOrderBySequenceOrderAsc(Long lessonId);
    /**
     * Finds records matching module ID among the supplied values.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByModuleIdIn(Collection<Long> moduleIds);
    /**
     * Checks whether a record matches module ID and lesson ID and sequence order.
     */
    boolean existsByModuleIdAndLessonIdAndSequenceOrder(
            Long moduleId, Long lessonId, Integer sequenceOrder);
    /**
     * Checks whether a record matches module ID and lesson ID and sequence order and ID not.
     */
    boolean existsByModuleIdAndLessonIdAndSequenceOrderAndIdNot(
            Long moduleId, Long lessonId, Integer sequenceOrder, Long id);
    /**
     * Checks whether a record matches module ID and sequence order.
     */
    boolean existsByModuleIdAndSequenceOrder(Long moduleId, Integer sequenceOrder);
    /**
     * Checks whether a record matches module ID and sequence order and ID not.
     */
    boolean existsByModuleIdAndSequenceOrderAndIdNot(Long moduleId, Integer sequenceOrder, Long id);
}
