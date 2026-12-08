package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.Lesson;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LessonRepository extends JpaRepository<Lesson, Long> {
    @EntityGraph(attributePaths = {"module"})
    List<Lesson> findByModuleIdOrderBySequenceOrderAsc(Long moduleId);
    @EntityGraph(attributePaths = {"module"})
    List<Lesson> findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(Long moduleId);
    Optional<Lesson> findByIdAndModuleId(Long id, Long moduleId);
    boolean existsByModuleIdAndSequenceOrder(Long moduleId, Integer sequenceOrder);
    boolean existsByModuleIdAndSequenceOrderAndIdNot(Long moduleId, Integer sequenceOrder, Long id);
}
