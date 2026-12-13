package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.CourseEnrollment;
import com.aktibolms.backend.entity.EnrollmentStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.Collection;

/**
 * Spring Data repository for course enrollment; derived queries define the persistence lookup contract.
 */
public interface CourseEnrollmentRepository extends JpaRepository<CourseEnrollment, Long> {
    /**
     * Finds records matching student ID and assignment ID.
     */
    Optional<CourseEnrollment> findByStudentIdAndAssignmentId(Long studentId, Long assignmentId);
    /**
     * Finds records matching student ID and course ID.
     */
    List<CourseEnrollment> findByStudentIdAndCourseId(Long studentId, Long courseId);
    /**
     * Finds records matching course ID and assignment is null.
     */
    List<CourseEnrollment> findByCourseIdAndAssignmentIsNull(Long courseId);
    /**
     * Finds records matching student ID. Ordered by enrolled at descending.
     */
    @EntityGraph(attributePaths = {"student", "course", "assignment", "assignment.instructor"})
    List<CourseEnrollment> findByStudentIdOrderByEnrolledAtDesc(Long studentId);
    /**
     * Finds records matching course ID. Ordered by enrolled at descending.
     */
    @EntityGraph(attributePaths = {"student", "course", "assignment", "assignment.instructor"})
    List<CourseEnrollment> findByCourseIdOrderByEnrolledAtDesc(Long courseId);
    /**
     * Finds records matching assignment ID. Ordered by enrolled at descending.
     */
    @EntityGraph(attributePaths = {"student", "course", "assignment", "assignment.instructor"})
    List<CourseEnrollment> findByAssignmentIdOrderByEnrolledAtDesc(Long assignmentId);
    /**
     * Finds records matching assignment is null.
     */
    List<CourseEnrollment> findByAssignmentIsNull();
    /**
     * Checks whether a record matches student ID and course ID and status in the supplied set.
     */
    boolean existsByStudentIdAndCourseIdAndStatusIn(
            Long studentId, Long courseId, List<EnrollmentStatus> statuses);

    @Query("select count(enrollment) > 0 from CourseEnrollment enrollment "
            + "join enrollment.assignment assignment "
            + "where enrollment.student.id = :studentId and enrollment.course.id = :courseId "
            + "and assignment.instructor.id = :instructorId and assignment.isActive = true "
            + "and enrollment.status in :statuses")
    boolean existsActiveInstructorEnrollment(
            @Param("studentId") Long studentId,
            @Param("courseId") Long courseId,
            @Param("instructorId") Long instructorId,
            @Param("statuses") Collection<EnrollmentStatus> statuses);
}
