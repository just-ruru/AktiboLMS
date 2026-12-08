package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.StudentActivityProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface StudentActivityProgressRepository extends JpaRepository<StudentActivityProgress, Long> {
    Optional<StudentActivityProgress> findByStudentIdAndBlockId(Long studentId, Long blockId);
    List<StudentActivityProgress> findByStudentIdAndBlockIdIn(Long studentId, Collection<Long> blockIds);
    List<StudentActivityProgress> findByStudentIdAndBlockLessonId(Long studentId, Long lessonId);
}
