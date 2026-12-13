package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.CourseRequest;
import com.aktibolms.backend.dto.response.CourseResponse;
import com.aktibolms.backend.entity.Course;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.CourseRepository;
import com.aktibolms.backend.repository.CourseAssignmentRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Application service for course use cases, coordinating persistence and domain rules.
 */
@Service
@Transactional
public class CourseService {

    private final CourseRepository courseRepository;
    private final CourseAssignmentRepository assignmentRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public CourseService(
            CourseRepository courseRepository,
            CourseAssignmentRepository assignmentRepository,
            BCryptPasswordEncoder passwordEncoder) {
        this.courseRepository = courseRepository;
        this.assignmentRepository = assignmentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Creates a course from the supplied request.
     */
    public CourseResponse createCourse(CourseRequest request) {
        if (courseRepository.existsByCourseCode(request.getCourseCode())) {
            throw new IllegalArgumentException("Course code already exists: " + request.getCourseCode());
        }

        Course course = new Course();
        applyRequest(course, request);
        return new CourseResponse(courseRepository.save(course));
    }

    /**
     * Returns the specified course.
     */
    @Transactional(readOnly = true)
    public CourseResponse getCourseById(Long id) {
        return new CourseResponse(findPublishedCourse(id));
    }

    /**
     * Returns course details for instructor management.
     */
    @Transactional(readOnly = true)
    public CourseResponse getManageCourseById(Long id) {
        return new CourseResponse(findAvailableCourse(id));
    }

    /**
     * Returns course details for instructor management.
     */
    @Transactional(readOnly = true)
    public CourseResponse getManageCourseById(Long id, Long instructorId) {
        ensureInstructorAssigned(instructorId, id);
        return new CourseResponse(findAvailableCourse(id));
    }

    /**
     * Lists courses using the supplied pagination.
     */
    @Transactional(readOnly = true)
    public Page<CourseResponse> getAllCourses(Pageable pageable) {
        return courseRepository.findByStatusNot(CourseStatus.ARCHIVED, pageable)
                .map(CourseResponse::new);
    }

    /**
     * Lists courses assigned to the specified instructor.
     */
    @Transactional(readOnly = true)
    public Page<CourseResponse> getInstructorCourses(Long instructorId, Pageable pageable) {
        return assignmentRepository.findCoursesForInstructor(
                        instructorId, CourseStatus.ARCHIVED, pageable)
                .map(CourseResponse::new);
    }

    /**
     * Lists published courses using the supplied pagination.
     */
    @Transactional(readOnly = true)
    public Page<CourseResponse> getPublishedCourses(Pageable pageable) {
        return courseRepository.findByStatus(CourseStatus.PUBLISHED, pageable)
                .map(CourseResponse::new);
    }

    /**
     * Updates the specified course.
     */
    public CourseResponse updateCourse(Long id, CourseRequest request) {
        Course course = findAvailableCourse(id);
        if (!course.getCourseCode().equals(request.getCourseCode())
                && courseRepository.existsByCourseCode(request.getCourseCode())) {
            throw new IllegalArgumentException("Course code already exists: " + request.getCourseCode());
        }

        applyRequest(course, request);
        return new CourseResponse(courseRepository.save(course));
    }

    /**
     * Updates the specified course.
     */
    public CourseResponse updateCourse(Long id, CourseRequest request, Long instructorId) {
        ensureInstructorAssigned(instructorId, id);
        return updateCourse(id, request);
    }

    /**
     * Archives the specified course rather than deleting its history.
     */
    public void archiveCourse(Long id) {
        Course course = findAvailableCourse(id);
        course.setStatus(CourseStatus.ARCHIVED);
        courseRepository.save(course);
    }

    /**
     * Archives the specified course rather than deleting its history.
     */
    public void archiveCourse(Long id, Long instructorId) {
        ensureInstructorAssigned(instructorId, id);
        archiveCourse(id);
    }

    private void ensureInstructorAssigned(Long instructorId, Long courseId) {
        if (!assignmentRepository.existsByInstructorIdAndCourseIdAndIsActiveTrue(instructorId, courseId)) {
            throw new ResourceNotFoundException("Course not found in this instructor's assignments");
        }
    }

    Course findAvailableCourse(Long id) {
        return courseRepository.findById(id)
                .filter(course -> course.getStatus() != CourseStatus.ARCHIVED)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
    }

    Course findPublishedCourse(Long id) {
        return courseRepository.findById(id)
                .filter(course -> course.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published course not found with id: " + id));
    }

    private void applyRequest(Course course, CourseRequest request) {
        String enrollmentCode = request.getEnrollmentCode();
        if (Boolean.TRUE.equals(request.getRequireEnrollmentCode())) {
            if (enrollmentCode != null && !enrollmentCode.isBlank()) {
                String normalizedCode = enrollmentCode.trim();
                if (normalizedCode.length() < 4) {
                    throw new IllegalArgumentException("Enrollment codes must contain at least 4 characters");
                }
                course.setEnrollmentCodeHash(passwordEncoder.encode(normalizedCode));
            } else if (course.getEnrollmentCodeHash() == null) {
                throw new IllegalArgumentException(
                        "An enrollment code is required when code-protected enrollment is enabled");
            }
        } else if (Boolean.FALSE.equals(request.getRequireEnrollmentCode())) {
            course.setEnrollmentCodeHash(null);
        }
        course.setCourseCode(request.getCourseCode());
        course.setCourseTitle(request.getCourseTitle());
        course.setDescription(request.getDescription());
        course.setUnits(request.getUnits());
        course.setStatus(request.getStatus());
    }
}
