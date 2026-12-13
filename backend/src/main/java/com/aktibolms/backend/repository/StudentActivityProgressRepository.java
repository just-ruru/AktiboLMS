package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.StudentActivityProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Spring Data repository for student activity progress; derived queries define the persistence lookup contract.
 */
public interface StudentActivityProgressRepository extends JpaRepository<StudentActivityProgress, Long> {
    /**
     * Finds records matching student ID and block ID.
     */
    Optional<StudentActivityProgress> findByStudentIdAndBlockId(Long studentId, Long blockId);
    /**
     * Finds records matching student ID and block ID among the supplied values.
     */
    List<StudentActivityProgress> findByStudentIdAndBlockIdIn(Long studentId, Collection<Long> blockIds);
    /**
     * Finds records matching student ID and block lesson ID.
     */
    List<StudentActivityProgress> findByStudentIdAndBlockLessonId(Long studentId, Long lessonId);
}
