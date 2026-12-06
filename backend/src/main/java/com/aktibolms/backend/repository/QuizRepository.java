package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.Quiz;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizRepository extends JpaRepository<Quiz, Long> {
    List<Quiz> findByModuleIdAndLessonIsNullAndPublishedTrueOrderBySequenceOrderAsc(Long moduleId);
    List<Quiz> findByModuleIdOrderByCreatedAtAsc(Long moduleId);
    List<Quiz> findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(Long lessonId);
    List<Quiz> findByLessonIdOrderBySequenceOrderAsc(Long lessonId);
    boolean existsByModuleIdAndSequenceOrder(Long moduleId, Integer sequenceOrder);
    boolean existsByModuleIdAndSequenceOrderAndIdNot(Long moduleId, Integer sequenceOrder, Long id);
}
