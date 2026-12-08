package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.CourseEnrollment;
import com.aktibolms.backend.entity.EnrollmentStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourseEnrollmentRepository extends JpaRepository<CourseEnrollment, Long> {
    Optional<CourseEnrollment> findByStudentIdAndAssignmentId(Long studentId, Long assignmentId);
    List<CourseEnrollment> findByStudentIdAndCourseId(Long studentId, Long courseId);
    @EntityGraph(attributePaths = {"student", "course", "assignment", "assignment.instructor"})
    List<CourseEnrollment> findByStudentIdOrderByEnrolledAtDesc(Long studentId);
    @EntityGraph(attributePaths = {"student", "course", "assignment", "assignment.instructor"})
    List<CourseEnrollment> findByCourseIdOrderByEnrolledAtDesc(Long courseId);
    @EntityGraph(attributePaths = {"student", "course", "assignment", "assignment.instructor"})
    List<CourseEnrollment> findByAssignmentIdOrderByEnrolledAtDesc(Long assignmentId);
    List<CourseEnrollment> findByAssignmentIsNull();
    boolean existsByStudentIdAndCourseIdAndStatusIn(
            Long studentId, Long courseId, List<EnrollmentStatus> statuses);
}
