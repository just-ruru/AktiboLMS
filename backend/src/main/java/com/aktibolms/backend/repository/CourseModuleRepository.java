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

/**
 * Spring Data repository for course module; derived queries define the persistence lookup contract.
 */
public interface CourseModuleRepository extends JpaRepository<CourseModule, Long> {

    /**
     * Finds records matching course ID and not archived. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"course"})
    List<CourseModule> findByCourseIdAndIsArchivedFalseOrderBySequenceOrderAsc(Long courseId);

    /**
     * Finds records matching course ID and not archived andpublished. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"course"})
    List<CourseModule> findByCourseIdAndIsArchivedFalseAndIsPublishedTrueOrderBySequenceOrderAsc(Long courseId);

    /**
     * Finds records matching course ID and instructor ID and not archived. Ordered by sequence order ascending.
     */
    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseModule> findByCourseIdAndInstructorIdAndIsArchivedFalseOrderBySequenceOrderAsc(
            Long courseId, Long instructorId);

    /**
     * Finds records matching course ID and instructor ID and not archived andpublished. Ordered by sequence order
     * ascending.
     */
    @EntityGraph(attributePaths = {"course", "instructor"})
    List<CourseModule> findByCourseIdAndInstructorIdAndIsArchivedFalseAndIsPublishedTrueOrderBySequenceOrderAsc(
            Long courseId, Long instructorId);

    /**
     * Finds records matching ID and course ID and not archived.
     */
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

    /**
     * Finds records matching ID and course ID and instructor ID and not archived.
     */
    Optional<CourseModule> findByIdAndCourseIdAndInstructorIdAndIsArchivedFalse(
            Long id, Long courseId, Long instructorId);

    /**
     * Checks whether a record matches ID and course ID and instructor ID and not archived.
     */
    boolean existsByIdAndCourseIdAndInstructorIdAndIsArchivedFalse(Long id, Long courseId, Long instructorId);

    /**
     * Checks whether a record matches course ID and sequence order and not archived.
     */
    boolean existsByCourseIdAndSequenceOrderAndIsArchivedFalse(Long courseId, Integer sequenceOrder);

    /**
     * Checks whether a record matches course ID and sequence order and ID not and not archived.
     */
    boolean existsByCourseIdAndSequenceOrderAndIdNotAndIsArchivedFalse(Long courseId, Integer sequenceOrder, Long id);
}
