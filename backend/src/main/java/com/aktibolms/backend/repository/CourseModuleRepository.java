package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.CourseModule;
import com.aktibolms.backend.entity.EnrollmentStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.Collection;

public interface CourseModuleRepository extends JpaRepository<CourseModule, Long> {

    @EntityGraph(attributePaths = {"course"})
    List<CourseModule> findByCourseIdAndIsArchivedFalseOrderBySequenceOrderAsc(Long courseId);

    @EntityGraph(attributePaths = {"course"})
    List<CourseModule> findByCourseIdAndIsArchivedFalseAndIsPublishedTrueOrderBySequenceOrderAsc(Long courseId);

    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseModule> findByCourseIdAndInstructorIdAndIsArchivedFalseOrderBySequenceOrderAsc(
            Long courseId, Long instructorId);

    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseModule> findByCourseIdAndInstructorIdAndIsArchivedFalseAndIsPublishedTrueOrderBySequenceOrderAsc(
            Long courseId, Long instructorId);

    @EntityGraph(attributePaths = {"course", "instructor"})
    @Query("select module from CourseModule module "
            + "where module.course.id = :courseId and module.isArchived = false and module.isPublished = true "
            + "and module.instructor.id in (select assignment.instructor.id from CourseEnrollment enrollment "
            + "join enrollment.assignment assignment "
            + "where enrollment.course.id = :courseId and enrollment.student.id = :studentId "
            + "and enrollment.status in :statuses and assignment.isActive = true) "
            + "order by module.sequenceOrder asc")
    List<CourseModule> findPublishedModulesForStudent(
            @Param("courseId") Long courseId,
            @Param("studentId") Long studentId,
            @Param("statuses") Collection<EnrollmentStatus> statuses);

    Optional<CourseModule> findByIdAndCourseIdAndIsArchivedFalse(Long id, Long courseId);

    Optional<CourseModule> findByIdAndCourseIdAndInstructorIdAndIsArchivedFalse(
            Long id, Long courseId, Long instructorId);

    boolean existsByIdAndCourseIdAndInstructorIdAndIsArchivedFalse(Long id, Long courseId, Long instructorId);

    boolean existsByCourseIdAndSequenceOrderAndIsArchivedFalse(Long courseId, Integer sequenceOrder);

    boolean existsByCourseIdAndSequenceOrderAndIdNotAndIsArchivedFalse(Long courseId, Integer sequenceOrder, Long id);
}
