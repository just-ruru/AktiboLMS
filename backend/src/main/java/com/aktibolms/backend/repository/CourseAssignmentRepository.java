package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.CourseAssignment;
import com.aktibolms.backend.entity.CourseStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourseAssignmentRepository extends JpaRepository<CourseAssignment, Long> {

    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByCourseIdAndIsActiveTrueOrderByCreatedAtAsc(Long courseId);

    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByIsActiveTrueOrderByCreatedAtAsc();

    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByIsActiveTrueAndCourse_StatusOrderByCreatedAtAsc(CourseStatus status);

    Optional<CourseAssignment> findByIdAndCourseIdAndIsActiveTrue(Long id, Long courseId);

    Optional<CourseAssignment> findByCourseIdAndInstructorIdAndSemesterAndAcademicYear(
            Long courseId, Long instructorId, String semester, String academicYear);
}
