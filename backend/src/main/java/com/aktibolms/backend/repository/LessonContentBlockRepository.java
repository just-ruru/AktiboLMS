package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.LessonContentBlock;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LessonContentBlockRepository extends JpaRepository<LessonContentBlock, Long> {
    List<LessonContentBlock> findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(Long moduleId);
    List<LessonContentBlock> findByModuleIdOrderBySequenceOrderAsc(Long moduleId);
    Optional<LessonContentBlock> findByIdAndModuleId(Long id, Long moduleId);
    boolean existsByModuleIdAndSequenceOrder(Long moduleId, Integer sequenceOrder);
}
