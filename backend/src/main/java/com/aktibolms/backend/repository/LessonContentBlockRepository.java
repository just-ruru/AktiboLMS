package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.LessonContentBlock;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data repository for lesson content block; derived queries define the persistence lookup contract.
 */
public interface LessonContentBlockRepository extends JpaRepository<LessonContentBlock, Long> {
    /**
     * Finds records matching module ID and lesson is null and published. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<LessonContentBlock> findByModuleIdAndLessonIsNullAndPublishedTrueOrderBySequenceOrderAsc(Long moduleId);
    /**
     * Finds records matching module ID. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<LessonContentBlock> findByModuleIdOrderBySequenceOrderAsc(Long moduleId);
    /**
     * Finds records matching module ID and lesson is null. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<LessonContentBlock> findByModuleIdAndLessonIsNullOrderBySequenceOrderAsc(Long moduleId);
    /**
     * Finds records matching lesson ID and published. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<LessonContentBlock> findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(Long lessonId);
    /**
     * Finds records matching lesson ID. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<LessonContentBlock> findByLessonIdOrderBySequenceOrderAsc(Long lessonId);
    /**
     * Finds records matching ID and module ID.
     */
    Optional<LessonContentBlock> findByIdAndModuleId(Long id, Long moduleId);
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
