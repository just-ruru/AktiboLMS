package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.Quiz;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizRepository extends JpaRepository<Quiz, Long> {
    List<Quiz> findByModuleIdAndPublishedTrueOrderByCreatedAtAsc(Long moduleId);
    List<Quiz> findByModuleIdOrderByCreatedAtAsc(Long moduleId);
}
