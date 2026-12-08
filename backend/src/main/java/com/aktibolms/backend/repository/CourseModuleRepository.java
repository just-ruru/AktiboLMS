package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.CourseModule;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourseModuleRepository extends JpaRepository<CourseModule, Long> {

    @EntityGraph(attributePaths = {"course"})
    List<CourseModule> findByCourseIdAndIsArchivedFalseOrderBySequenceOrderAsc(Long courseId);

    @EntityGraph(attributePaths = {"course"})
    List<CourseModule> findByCourseIdAndIsArchivedFalseAndIsPublishedTrueOrderBySequenceOrderAsc(Long courseId);

    Optional<CourseModule> findByIdAndCourseIdAndIsArchivedFalse(Long id, Long courseId);

    boolean existsByCourseIdAndSequenceOrderAndIsArchivedFalse(Long courseId, Integer sequenceOrder);

    boolean existsByCourseIdAndSequenceOrderAndIdNotAndIsArchivedFalse(Long courseId, Integer sequenceOrder, Long id);
}
