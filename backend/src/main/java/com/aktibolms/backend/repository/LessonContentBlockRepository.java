package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.LessonContentBlock;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LessonContentBlockRepository extends JpaRepository<LessonContentBlock, Long> {
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<LessonContentBlock> findByModuleIdAndLessonIsNullAndPublishedTrueOrderBySequenceOrderAsc(Long moduleId);
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<LessonContentBlock> findByModuleIdOrderBySequenceOrderAsc(Long moduleId);
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<LessonContentBlock> findByModuleIdAndLessonIsNullOrderBySequenceOrderAsc(Long moduleId);
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<LessonContentBlock> findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(Long lessonId);
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<LessonContentBlock> findByLessonIdOrderBySequenceOrderAsc(Long lessonId);
    Optional<LessonContentBlock> findByIdAndModuleId(Long id, Long moduleId);
    boolean existsByModuleIdAndLessonIdAndSequenceOrder(
            Long moduleId, Long lessonId, Integer sequenceOrder);
    boolean existsByModuleIdAndLessonIdAndSequenceOrderAndIdNot(
            Long moduleId, Long lessonId, Integer sequenceOrder, Long id);
    boolean existsByModuleIdAndSequenceOrder(Long moduleId, Integer sequenceOrder);
    boolean existsByModuleIdAndSequenceOrderAndIdNot(Long moduleId, Integer sequenceOrder, Long id);
}
