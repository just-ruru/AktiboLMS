package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.Course;
import com.aktibolms.backend.entity.CourseStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data repository for course; derived queries define the persistence lookup contract.
 */
public interface CourseRepository extends JpaRepository<Course, Long> {

    /**
     * Checks whether a record matches course code.
     */
    boolean existsByCourseCode(String courseCode);

    /**
     * Finds records matching status other than the supplied value.
     */
    Page<Course> findByStatusNot(CourseStatus status, Pageable pageable);

    /**
     * Finds records matching status.
     */
    Page<Course> findByStatus(CourseStatus status, Pageable pageable);
}
