package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.CodeSubmission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CodeSubmissionRepository extends JpaRepository<CodeSubmission, Long> {
    List<CodeSubmission> findByStudentIdOrderBySubmittedAtDesc(Long studentId);
    List<CodeSubmission> findByModuleIdOrderBySubmittedAtDesc(Long moduleId);
    boolean existsByStudentIdAndActivityBlock_IdAndStatus(
            Long studentId, Long activityBlockId, com.aktibolms.backend.entity.CodeSubmissionStatus status);
    boolean existsByStudentIdAndActivityBlock_IdAndStatusAndPassedTrue(
            Long studentId, Long activityBlockId, com.aktibolms.backend.entity.CodeSubmissionStatus status);
}
