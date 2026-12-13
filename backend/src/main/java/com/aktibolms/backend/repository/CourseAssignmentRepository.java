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

/**
 * Spring Data repository for course assignment; derived queries define the persistence lookup contract.
 */
public interface CourseAssignmentRepository extends JpaRepository<CourseAssignment, Long> {

    /**
     * Finds records matching course ID and active. Ordered by created at ascending.
     */
    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByCourseIdAndIsActiveTrueOrderByCreatedAtAsc(Long courseId);

    /**
     * Finds records matching active. Ordered by created at ascending.
     */
    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByIsActiveTrueOrderByCreatedAtAsc();

    /**
     * Finds records matching active and course status. Ordered by created at ascending.
     */
    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByIsActiveTrueAndCourse_StatusOrderByCreatedAtAsc(CourseStatus status);

    /**
     * Finds records matching instructor ID and active and course status other than the supplied value. Ordered by
     * created at ascending.
     */
    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseAssignment> findByInstructorIdAndIsActiveTrueAndCourse_StatusNotOrderByCreatedAtAsc(
            Long instructorId, CourseStatus status);

    /**
     * Lists courses assigned to an instructor while excluding the supplied course status.
     */
    @Query("select course from Course course "
            + "where course.status <> :status "
            + "and exists (select assignment.id from CourseAssignment assignment "
            + "where assignment.course = course "
            + "and assignment.instructor.id = :instructorId and assignment.isActive = true)")
    Page<Course> findCoursesForInstructor(
            @Param("instructorId") Long instructorId,
            @Param("status") CourseStatus status,
            Pageable pageable);

    /**
     * Finds records matching ID and course ID and active.
     */
    Optional<CourseAssignment> findByIdAndCourseIdAndIsActiveTrue(Long id, Long courseId);

    /**
     * Finds records matching course ID and instructor ID and semester and academic year and section.
     */
    Optional<CourseAssignment> findByCourseIdAndInstructorIdAndSemesterAndAcademicYearAndSection(
            Long courseId, Long instructorId, String semester, String academicYear, String section);

    /**
     * Finds records matching course ID and active.
     */
    List<CourseAssignment> findByCourseIdAndIsActiveTrue(Long courseId);

    /**
     * Finds records matching instructor ID and active.
     */
    List<CourseAssignment> findByInstructorIdAndIsActiveTrue(Long instructorId);

    /**
     * Finds assignments that have no section label.
     */
    List<CourseAssignment> findBySectionIsNull();

    /**
     * Checks whether a record matches instructor ID and course ID and active.
     */
    boolean existsByInstructorIdAndCourseIdAndIsActiveTrue(Long instructorId, Long courseId);

    /**
     * Checks whether a record matches ID and instructor ID and active.
     */
    boolean existsByIdAndInstructorIdAndIsActiveTrue(Long id, Long instructorId);
}
