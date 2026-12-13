package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.StudentProgress;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Spring Data repository for student progress; derived queries define the persistence lookup contract.
 */
public interface StudentProgressRepository extends JpaRepository<StudentProgress, Long> {
    /**
     * Finds records matching student ID and module ID.
     */
    Optional<StudentProgress> findByStudentIdAndModuleId(Long studentId, Long moduleId);
    /**
     * Finds records matching student ID and module ID among the supplied values.
     */
    List<StudentProgress> findByStudentIdAndModuleIdIn(Long studentId, Collection<Long> moduleIds);
    /**
     * Finds records matching student ID. Ordered by updated at descending.
     */
    @EntityGraph(attributePaths = {"student", "module.course"})
    List<StudentProgress> findByStudentIdOrderByUpdatedAtDesc(Long studentId);
    /**
     * Finds records matching module ID. Ordered by updated at descending.
     */
    @EntityGraph(attributePaths = {"student", "module.course"})
    List<StudentProgress> findByModuleIdOrderByUpdatedAtDesc(Long moduleId);
    /**
     * Finds records matching module ID among the supplied values.
     */
    @EntityGraph(attributePaths = {"student", "module.course"})
    List<StudentProgress> findByModuleIdIn(Collection<Long> moduleIds);
}
