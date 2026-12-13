package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.Lesson;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data repository for lesson; derived queries define the persistence lookup contract.
 */
public interface LessonRepository extends JpaRepository<Lesson, Long> {
    /**
     * Finds records matching module ID. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module"})
    List<Lesson> findByModuleIdOrderBySequenceOrderAsc(Long moduleId);
    /**
     * Finds records matching module ID and published. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"module"})
    List<Lesson> findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(Long moduleId);
    /**
     * Finds records matching ID and module ID.
     */
    Optional<Lesson> findByIdAndModuleId(Long id, Long moduleId);
    /**
     * Checks whether a record matches module ID and sequence order.
     */
    boolean existsByModuleIdAndSequenceOrder(Long moduleId, Integer sequenceOrder);
    /**
     * Checks whether a record matches module ID and sequence order and ID not.
     */
    boolean existsByModuleIdAndSequenceOrderAndIdNot(Long moduleId, Integer sequenceOrder, Long id);
}
