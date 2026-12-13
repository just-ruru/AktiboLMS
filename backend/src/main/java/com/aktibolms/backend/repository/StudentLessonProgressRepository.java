package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.StudentLessonProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Spring Data repository for student lesson progress; derived queries define the persistence lookup contract.
 */
public interface StudentLessonProgressRepository extends JpaRepository<StudentLessonProgress, Long> {
    /**
     * Finds records matching student ID and lesson ID.
     */
    Optional<StudentLessonProgress> findByStudentIdAndLessonId(Long studentId, Long lessonId);
    /**
     * Finds records matching student ID and lesson ID among the supplied values.
     */
    List<StudentLessonProgress> findByStudentIdAndLessonIdIn(Long studentId, Collection<Long> lessonIds);
    /**
     * Finds records matching student ID. Ordered by completed at descending.
     */
    List<StudentLessonProgress> findByStudentIdOrderByCompletedAtDesc(Long studentId);
    /**
     * Checks whether a record matches student ID and lesson ID.
     */
    boolean existsByStudentIdAndLessonId(Long studentId, Long lessonId);
}
