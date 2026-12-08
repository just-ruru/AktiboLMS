package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.StudentLessonProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface StudentLessonProgressRepository extends JpaRepository<StudentLessonProgress, Long> {
    Optional<StudentLessonProgress> findByStudentIdAndLessonId(Long studentId, Long lessonId);
    List<StudentLessonProgress> findByStudentIdAndLessonIdIn(Long studentId, Collection<Long> lessonIds);
    List<StudentLessonProgress> findByStudentIdOrderByCompletedAtDesc(Long studentId);
    boolean existsByStudentIdAndLessonId(Long studentId, Long lessonId);
}
