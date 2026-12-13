package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.Instructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

    /**
     * Finds records matching instructor ID.
     */
@Repository
public interface InstructorRepository extends JpaRepository<Instructor, Long> {

    /**
     * Finds records matching instructor ID.
     */
    Optional<Instructor> findByInstructorId(String instructorId);

    /**
     * Finds records matching email.
     */
    Optional<Instructor> findByEmail(String email);

    /**
     * Finds records matching email ignore case.
     */
    Optional<Instructor> findByEmailIgnoreCase(String email);

    /**
     * Checks whether a record matches email.
     */
    boolean existsByEmail(String email);

    /**
     * Checks whether a record matches instructor ID.
     */
    boolean existsByInstructorId(String instructorId);

    /**
     * Finds records matching active.
     */
    Page<Instructor> findByIsActiveTrue(Pageable pageable);
}
