package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.CodeSubmission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Spring Data repository for code submission; derived queries define the persistence lookup contract.
 */
public interface CodeSubmissionRepository extends JpaRepository<CodeSubmission, Long> {
    /**
     * Finds records matching student ID. Ordered by submitted at descending.
     */
    List<CodeSubmission> findByStudentIdOrderBySubmittedAtDesc(Long studentId);
    /**
     * Finds records matching module ID. Ordered by submitted at descending.
     */
    List<CodeSubmission> findByModuleIdOrderBySubmittedAtDesc(Long moduleId);
    /**
     * Checks whether a record matches student ID and activity block ID and status.
     */
    boolean existsByStudentIdAndActivityBlock_IdAndStatus(
            Long studentId, Long activityBlockId, com.aktibolms.backend.entity.CodeSubmissionStatus status);
    /**
     * Checks whether a record matches student ID and activity block ID and status and passed.
     */
    boolean existsByStudentIdAndActivityBlock_IdAndStatusAndPassedTrue(
            Long studentId, Long activityBlockId, com.aktibolms.backend.entity.CodeSubmissionStatus status);
}
