package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.StudentProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudentProgressRepository extends JpaRepository<StudentProgress, Long> {
    Optional<StudentProgress> findByStudentIdAndModuleId(Long studentId, Long moduleId);
    List<StudentProgress> findByStudentIdOrderByUpdatedAtDesc(Long studentId);
    List<StudentProgress> findByModuleIdOrderByUpdatedAtDesc(Long moduleId);
}
