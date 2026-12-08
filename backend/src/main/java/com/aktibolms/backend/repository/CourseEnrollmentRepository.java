package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.CourseEnrollment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourseEnrollmentRepository extends JpaRepository<CourseEnrollment, Long> {
    Optional<CourseEnrollment> findByStudentIdAndCourseId(Long studentId, Long courseId);
    @EntityGraph(attributePaths = {"student", "course"})
    List<CourseEnrollment> findByStudentIdOrderByEnrolledAtDesc(Long studentId);
    @EntityGraph(attributePaths = {"student", "course"})
    List<CourseEnrollment> findByCourseIdOrderByEnrolledAtDesc(Long courseId);
    boolean existsByStudentIdAndCourseId(Long studentId, Long courseId);
}
