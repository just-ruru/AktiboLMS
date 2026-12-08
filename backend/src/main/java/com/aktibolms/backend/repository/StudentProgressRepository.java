package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.StudentProgress;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface StudentProgressRepository extends JpaRepository<StudentProgress, Long> {
    Optional<StudentProgress> findByStudentIdAndModuleId(Long studentId, Long moduleId);
    List<StudentProgress> findByStudentIdAndModuleIdIn(Long studentId, Collection<Long> moduleIds);
    @EntityGraph(attributePaths = {"student", "module.course"})
    List<StudentProgress> findByStudentIdOrderByUpdatedAtDesc(Long studentId);
    @EntityGraph(attributePaths = {"student", "module.course"})
    List<StudentProgress> findByModuleIdOrderByUpdatedAtDesc(Long moduleId);
    @EntityGraph(attributePaths = {"student", "module.course"})
    List<StudentProgress> findByModuleIdIn(Collection<Long> moduleIds);
}
