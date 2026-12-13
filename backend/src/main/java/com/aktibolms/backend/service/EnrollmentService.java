package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.EnrollmentRequest;
import com.aktibolms.backend.dto.response.EnrollmentResponse;
import com.aktibolms.backend.entity.Course;
import com.aktibolms.backend.entity.CourseAssignment;
import com.aktibolms.backend.entity.CourseEnrollment;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.entity.EnrollmentStatus;
import com.aktibolms.backend.entity.Student;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.CourseEnrollmentRepository;
import com.aktibolms.backend.repository.CourseRepository;
import com.aktibolms.backend.repository.StudentRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * Application service for enrollment use cases, coordinating persistence and domain rules.
 */
@Service
@Transactional
public class EnrollmentService {
    private final CourseEnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final CourseAssignmentService assignmentService;
    private final BCryptPasswordEncoder passwordEncoder;

    public EnrollmentService(CourseEnrollmentRepository enrollmentRepository,
                             StudentRepository studentRepository,
                             CourseRepository courseRepository,
                             CourseAssignmentService assignmentService,
                             BCryptPasswordEncoder passwordEncoder) {
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.assignmentService = assignmentService;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Enrolls an active student in a published course section; an existing active enrollment is returned rather
     * than duplicated, cancelled enrollments are reactivated, and protected courses require a matching enrollment
     * code.
     */
    public EnrollmentResponse enroll(EnrollmentRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .filter(Student::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active student not found with id: " + request.getStudentId()));
        CourseAssignment assignment = resolveAssignment(request);
        Course course = assignment.getCourse();
        if (!course.getId().equals(request.getCourseId())) {
            throw new IllegalArgumentException("The selected section does not belong to this course");
        }
        course = courseRepository.findById(request.getCourseId())
                .filter(value -> value.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published course not found with id: " + request.getCourseId()));

        // A student may hold only one active enrolment per course. If one is already active,
        // return it instead of creating a duplicate record for another section.
        List<CourseEnrollment> courseEnrollments = enrollmentRepository
                .findByStudentIdAndCourseId(student.getId(), course.getId());
        Optional<CourseEnrollment> activeEnrolment = courseEnrollments.stream()
                .filter(enrolment -> enrolment.getStatus() == EnrollmentStatus.ENROLLED)
                .findFirst();
        if (activeEnrolment.isPresent()) {
            return new EnrollmentResponse(activeEnrolment.get());
        }

        // Re-activate a previously cancelled enrolment for this course.
        Optional<CourseEnrollment> cancelledEnrolment = courseEnrollments.stream()
                .filter(enrolment -> enrolment.getStatus() == EnrollmentStatus.CANCELLED)
                .findFirst();
        if (cancelledEnrolment.isPresent()) {
            CourseEnrollment enrolment = cancelledEnrolment.get();
            enrolment.setAssignment(assignment);
            enrolment.setStatus(EnrollmentStatus.ENROLLED);
            return new EnrollmentResponse(enrollmentRepository.save(enrolment));
        }

        var existing = enrollmentRepository.findByStudentIdAndAssignmentId(student.getId(), assignment.getId());
        if (existing.isPresent() && existing.get().getStatus() == EnrollmentStatus.ENROLLED) {
            return new EnrollmentResponse(existing.get());
        }

        if (course.getEnrollmentCodeHash() != null
                && (request.getEnrollmentCode() == null
                || !passwordEncoder.matches(request.getEnrollmentCode().trim(), course.getEnrollmentCodeHash()))) {
            throw new IllegalArgumentException("Invalid course enrollment code");
        }

        if (existing.isPresent()) {
            CourseEnrollment enrollment = existing.get();
            enrollment.setStatus(EnrollmentStatus.ENROLLED);
            return new EnrollmentResponse(enrollmentRepository.save(enrollment));
        }

        List<CourseEnrollment> legacyEnrollments = courseEnrollments.stream()
                .filter(enrolment -> enrolment.getAssignment() == null)
                .toList();
        if (legacyEnrollments.size() == 1) {
            CourseEnrollment legacyEnrolment = legacyEnrollments.get(0);
            legacyEnrolment.setAssignment(assignment);
            legacyEnrolment.setStatus(EnrollmentStatus.ENROLLED);
            return new EnrollmentResponse(enrollmentRepository.save(legacyEnrolment));
        }

        CourseEnrollment enrollment = new CourseEnrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        enrollment.setAssignment(assignment);
        return new EnrollmentResponse(enrollmentRepository.save(enrollment));
    }

    private CourseAssignment resolveAssignment(EnrollmentRequest request) {
        if (request.getAssignmentId() != null) {
            CourseAssignment assignment = assignmentService.findActiveAssignment(request.getAssignmentId());
            if (!assignment.getCourse().getId().equals(request.getCourseId())) {
                throw new IllegalArgumentException("The selected section does not belong to this course");
            }
            return assignment;
        }

        List<CourseAssignment> assignments = assignmentService.findActiveAssignments(request.getCourseId());
        if (assignments.size() != 1) {
            throw new IllegalArgumentException(assignments.isEmpty()
                    ? "This course has no active sections available for enrollment"
                    : "Choose a course section before enrolling");
        }
        return assignments.get(0);
    }

    /**
     * Lists enrollments for the specified student, newest first.
     */
    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getStudentEnrollments(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found with id: " + studentId);
        }
        return enrollmentRepository.findByStudentIdOrderByEnrolledAtDesc(studentId)
                .stream().map(EnrollmentResponse::new).toList();
    }

    /**
     * Lists enrollments for the specified course, newest first.
     */
    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getCourseEnrollments(Long courseId) {
        if (!courseRepository.existsById(courseId)) {
            throw new ResourceNotFoundException("Course not found with id: " + courseId);
        }
        return enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(courseId)
                .stream().map(EnrollmentResponse::new).toList();
    }

    /**
     * Lists enrollments in the specified active course section, newest first.
     */
    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getAssignmentEnrollments(Long assignmentId) {
        assignmentService.findActiveAssignment(assignmentId);
        return enrollmentRepository.findByAssignmentIdOrderByEnrolledAtDesc(assignmentId)
                .stream().map(EnrollmentResponse::new).toList();
    }

    /**
     * Updates the student's course enrollment status when exactly one matching enrollment exists.
     */
    public EnrollmentResponse updateStatus(Long studentId, Long courseId, EnrollmentStatus status) {
        List<CourseEnrollment> enrollments = enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId);
        if (enrollments.size() != 1) {
            throw new IllegalArgumentException(enrollments.isEmpty()
                    ? "Enrollment not found for student " + studentId + " and course " + courseId
                    : "Select a course section to update this enrollment");
        }
        CourseEnrollment enrollment = enrollments.get(0);
        enrollment.setStatus(status);
        return new EnrollmentResponse(enrollmentRepository.save(enrollment));
    }

    /**
     * Updates the student's enrollment status in the specified course section.
     */
    public EnrollmentResponse updateAssignmentStatus(
            Long studentId, Long assignmentId, EnrollmentStatus status) {
        CourseEnrollment enrollment = enrollmentRepository.findByStudentIdAndAssignmentId(studentId, assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Enrollment not found for student " + studentId + " and section " + assignmentId));
        enrollment.setStatus(status);
        return new EnrollmentResponse(enrollmentRepository.save(enrollment));
    }

    /**
     * Reports whether the student has an enrolled or completed enrollment in the course.
     */
    @Transactional(readOnly = true)
    public boolean isStudentEnrolledInCourse(Long studentId, Long courseId) {
        return enrollmentRepository.existsByStudentIdAndCourseIdAndStatusIn(
                studentId, courseId, List.of(EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED));
    }

    /**
     * Reports whether the student has an enrolled or completed enrollment in the section.
     */
    @Transactional(readOnly = true)
    public boolean isStudentEnrolledInAssignment(Long studentId, Long assignmentId) {
        return enrollmentRepository.findByStudentIdAndAssignmentId(studentId, assignmentId)
                .map(enrollment -> enrollment.getStatus() == EnrollmentStatus.ENROLLED
                        || enrollment.getStatus() == EnrollmentStatus.COMPLETED)
                .orElse(false);
    }
}
