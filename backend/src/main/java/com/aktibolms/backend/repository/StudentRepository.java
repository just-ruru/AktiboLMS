package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.Student;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

    /**
     * Finds records matching student ID.
     */
@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {

    /**
     * Finds records matching student ID.
     */
    Optional<Student> findByStudentId(String studentId);

    /**
     * Finds records matching email.
     */
    Optional<Student> findByEmail(String email);

    /**
     * Finds records matching email ignore case.
     */
    Optional<Student> findByEmailIgnoreCase(String email);

    /**
     * Checks whether a record matches email.
     */
    boolean existsByEmail(String email);

    /**
     * Checks whether a record matches student ID.
     */
    boolean existsByStudentId(String studentId);

    /**
     * Finds records matching active.
     */
    Page<Student> findByIsActiveTrue(Pageable pageable);
}
