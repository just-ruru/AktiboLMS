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

public interface CourseEnrollmentRepository extends JpaRepository<CourseEnrollment, Long> {
    Optional<CourseEnrollment> findByStudentIdAndAssignmentId(Long studentId, Long assignmentId);
    List<CourseEnrollment> findByStudentIdAndCourseId(Long studentId, Long courseId);
    List<CourseEnrollment> findByCourseIdAndAssignmentIsNull(Long courseId);
    @EntityGraph(attributePaths = {"student", "course", "assignment", "assignment.instructor"})
    List<CourseEnrollment> findByStudentIdOrderByEnrolledAtDesc(Long studentId);
    @EntityGraph(attributePaths = {"student", "course", "assignment", "assignment.instructor"})
    List<CourseEnrollment> findByCourseIdOrderByEnrolledAtDesc(Long courseId);
    @EntityGraph(attributePaths = {"student", "course", "assignment", "assignment.instructor"})
    List<CourseEnrollment> findByAssignmentIdOrderByEnrolledAtDesc(Long assignmentId);
    List<CourseEnrollment> findByAssignmentIsNull();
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
