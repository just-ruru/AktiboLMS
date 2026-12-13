package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.CourseAssignmentRequest;
import com.aktibolms.backend.dto.response.CourseAssignmentResponse;
import com.aktibolms.backend.entity.Course;
import com.aktibolms.backend.entity.CourseAssignment;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.entity.CourseEnrollment;
import com.aktibolms.backend.entity.Instructor;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.CourseAssignmentRepository;
import com.aktibolms.backend.repository.CourseEnrollmentRepository;
import com.aktibolms.backend.repository.CourseRepository;
import com.aktibolms.backend.repository.InstructorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Application service for course assignment use cases, coordinating persistence and domain rules.
 */
@Service
@Transactional
public class CourseAssignmentService {

    private final CourseRepository courseRepository;
    private final CourseAssignmentRepository assignmentRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final InstructorRepository instructorRepository;

    public CourseAssignmentService(
            CourseRepository courseRepository,
            CourseAssignmentRepository assignmentRepository,
            CourseEnrollmentRepository enrollmentRepository,
            InstructorRepository instructorRepository) {
        this.courseRepository = courseRepository;
        this.assignmentRepository = assignmentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.instructorRepository = instructorRepository;
    }

    /**
     * Assigns an instructor to a course section.
     */
    public CourseAssignmentResponse assignInstructor(Long courseId, CourseAssignmentRequest request) {
        Course course = findAvailableCourse(courseId);
        if (request.getInstructorId() == null) {
            throw new IllegalArgumentException("Instructor is required for a course section");
        }
        String section = request.getSection() == null ? "" : request.getSection().trim();
        if (section.isEmpty()) {
            throw new IllegalArgumentException("Section is required");
        }
        Instructor instructor = instructorRepository.findById(request.getInstructorId())
                .filter(Instructor::isActive)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Active instructor not found with id: " + request.getInstructorId()));

        return assignmentRepository.findByCourseIdAndInstructorIdAndSemesterAndAcademicYearAndSection(
                        courseId, instructor.getId(), request.getSemester(), request.getAcademicYear(), section)
                .map(existing -> {
                    if (existing.isActive()) {
                        throw new IllegalArgumentException(
                                "Instructor already handles this course section for the term");
                    }
                    existing.setActive(true);
                    CourseAssignment reactivated = assignmentRepository.save(existing);
                    associateLegacyEnrollmentsWithSingleSection(courseId);
                    return new CourseAssignmentResponse(reactivated);
                })
                .orElseGet(() -> {
                    CourseAssignment assignment = new CourseAssignment();
                    assignment.setCourse(course);
                    assignment.setInstructor(instructor);
                    assignment.setSemester(request.getSemester());
                    assignment.setAcademicYear(request.getAcademicYear());
                    assignment.setSection(section);
                    CourseAssignment created = assignmentRepository.save(assignment);
                    associateLegacyEnrollmentsWithSingleSection(courseId);
                    return new CourseAssignmentResponse(created);
                });
    }

    /**
     * Lists active assignments for the specified course.
     */
    @Transactional(readOnly = true)
    public List<CourseAssignmentResponse> getAssignments(Long courseId) {
        findPublishedCourse(courseId);
        return assignmentRepository.findByCourseIdAndIsActiveTrueOrderByCreatedAtAsc(courseId)
                .stream()
                .map(CourseAssignmentResponse::new)
                .toList();
    }

    /**
     * Lists active course assignments.
     */
    @Transactional(readOnly = true)
    public List<CourseAssignmentResponse> getAllAssignments() {
        return assignmentRepository.findByIsActiveTrueAndCourse_StatusOrderByCreatedAtAsc(CourseStatus.PUBLISHED)
                .stream()
                .map(CourseAssignmentResponse::new)
                .toList();
    }

    /**
     * Lists active course assignments for the specified instructor.
     */
    @Transactional(readOnly = true)
    public List<CourseAssignmentResponse> getInstructorAssignments(Long instructorId) {
        return assignmentRepository
                .findByInstructorIdAndIsActiveTrueAndCourse_StatusNotOrderByCreatedAtAsc(
                        instructorId, CourseStatus.ARCHIVED)
                .stream()
                .map(CourseAssignmentResponse::new)
                .toList();
    }

    /**
     * Reports whether the instructor has an active assignment in the course.
     */
    @Transactional(readOnly = true)
    public boolean isInstructorAssigned(Long instructorId, Long courseId) {
        return assignmentRepository.existsByInstructorIdAndCourseIdAndIsActiveTrue(instructorId, courseId);
    }

    /**
     * Reports whether the instructor owns the active assignment.
     */
    @Transactional(readOnly = true)
    public boolean isAssignmentOwnedBy(Long assignmentId, Long instructorId) {
        return assignmentRepository.existsByIdAndInstructorIdAndIsActiveTrue(assignmentId, instructorId);
    }

    /**
     * Returns the active course assignment with the specified ID.
     */
    @Transactional(readOnly = true)
    public CourseAssignment findActiveAssignment(Long assignmentId) {
        return assignmentRepository.findById(assignmentId)
                .filter(CourseAssignment::isActive)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Active course section not found with id: " + assignmentId));
    }

    /**
     * Lists active assignments for the specified course.
     */
    @Transactional(readOnly = true)
    public List<CourseAssignment> findActiveAssignments(Long courseId) {
        return assignmentRepository.findByCourseIdAndIsActiveTrueOrderByCreatedAtAsc(courseId);
    }

    private void associateLegacyEnrollmentsWithSingleSection(Long courseId) {
        List<CourseAssignment> activeAssignments =
                assignmentRepository.findByCourseIdAndIsActiveTrue(courseId);
        if (activeAssignments.size() != 1) {
            return;
        }

        List<CourseEnrollment> unassignedEnrollments =
                enrollmentRepository.findByCourseIdAndAssignmentIsNull(courseId);
        unassignedEnrollments.forEach(enrollment -> enrollment.setAssignment(activeAssignments.get(0)));
        enrollmentRepository.saveAll(unassignedEnrollments);
    }

    /**
     * Deactivates the course assignment while preserving its enrollment history.
     */
    public void removeAssignment(Long courseId, Long assignmentId) {
        findAvailableCourse(courseId);
        CourseAssignment assignment = assignmentRepository
                .findByIdAndCourseIdAndIsActiveTrue(assignmentId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Active course assignment not found with id: " + assignmentId));
        assignment.setActive(false);
        assignmentRepository.save(assignment);
    }

    /**
     * Deactivates the course assignment while preserving its enrollment history.
     */
    public void removeAssignment(Long courseId, Long assignmentId, Long instructorId) {
        findAvailableCourse(courseId);
        CourseAssignment assignment = assignmentRepository
                .findByIdAndCourseIdAndIsActiveTrue(assignmentId, courseId)
                .filter(value -> value.getInstructor().getId().equals(instructorId))
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Active course section not found with id: " + assignmentId));
        assignment.setActive(false);
        assignmentRepository.save(assignment);
    }

    private Course findAvailableCourse(Long courseId) {
        return courseRepository.findById(courseId)
                .filter(course -> course.getStatus() != CourseStatus.ARCHIVED)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));
    }

    private Course findPublishedCourse(Long courseId) {
        return courseRepository.findById(courseId)
                .filter(course -> course.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published course not found with id: " + courseId));
    }
}
