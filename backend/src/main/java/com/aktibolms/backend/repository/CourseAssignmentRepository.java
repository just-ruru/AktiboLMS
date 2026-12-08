package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.Course;
import com.aktibolms.backend.entity.CourseAssignment;
import com.aktibolms.backend.entity.CourseStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CourseAssignmentRepository extends JpaRepository<CourseAssignment, Long> {

    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByCourseIdAndIsActiveTrueOrderByCreatedAtAsc(Long courseId);

    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByIsActiveTrueOrderByCreatedAtAsc();

    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByIsActiveTrueAndCourse_StatusOrderByCreatedAtAsc(CourseStatus status);

    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByInstructorIdAndIsActiveTrueAndCourse_StatusNotOrderByCreatedAtAsc(
            Long instructorId, CourseStatus status);

    @Query("select course from Course course "
            + "where course.status <> :status "
            + "and exists (select assignment.id from CourseAssignment assignment "
            + "where assignment.course = course "
            + "and assignment.instructor.id = :instructorId and assignment.isActive = true)")
    Page<Course> findCoursesForInstructor(
            @Param("instructorId") Long instructorId,
            @Param("status") CourseStatus status,
            Pageable pageable);

    Optional<CourseAssignment> findByIdAndCourseIdAndIsActiveTrue(Long id, Long courseId);

    Optional<CourseAssignment> findByCourseIdAndInstructorIdAndSemesterAndAcademicYearAndSection(
            Long courseId, Long instructorId, String semester, String academicYear, String section);

    List<CourseAssignment> findByCourseIdAndIsActiveTrue(Long courseId);

    List<CourseAssignment> findByInstructorIdAndIsActiveTrue(Long instructorId);

    List<CourseAssignment> findBySectionIsNull();

    boolean existsByInstructorIdAndCourseIdAndIsActiveTrue(Long instructorId, Long courseId);

    boolean existsByIdAndInstructorIdAndIsActiveTrue(Long id, Long instructorId);
}
