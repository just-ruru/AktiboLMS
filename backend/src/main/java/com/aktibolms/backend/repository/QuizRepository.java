package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.Quiz;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface QuizRepository extends JpaRepository<Quiz, Long> {
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByModuleIdAndLessonIsNullAndPublishedTrueOrderBySequenceOrderAsc(Long moduleId);
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByModuleIdOrderByCreatedAtAsc(Long moduleId);
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByModuleIdAndLessonIsNullOrderBySequenceOrderAsc(Long moduleId);
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(Long lessonId);
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByLessonIdOrderBySequenceOrderAsc(Long lessonId);
    @EntityGraph(attributePaths = {"module", "lesson"})
    List<Quiz> findByModuleIdIn(Collection<Long> moduleIds);
    boolean existsByModuleIdAndLessonIdAndSequenceOrder(
            Long moduleId, Long lessonId, Integer sequenceOrder);
    boolean existsByModuleIdAndLessonIdAndSequenceOrderAndIdNot(
            Long moduleId, Long lessonId, Integer sequenceOrder, Long id);
    boolean existsByModuleIdAndSequenceOrder(Long moduleId, Integer sequenceOrder);
    boolean existsByModuleIdAndSequenceOrderAndIdNot(Long moduleId, Integer sequenceOrder, Long id);
}
