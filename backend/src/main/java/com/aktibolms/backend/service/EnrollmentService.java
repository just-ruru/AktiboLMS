package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.EnrollmentRequest;
import com.aktibolms.backend.dto.response.EnrollmentResponse;
import com.aktibolms.backend.entity.Course;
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

@Service
@Transactional
public class EnrollmentService {
    private final CourseEnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public EnrollmentService(CourseEnrollmentRepository enrollmentRepository,
                             StudentRepository studentRepository,
                             CourseRepository courseRepository,
                             BCryptPasswordEncoder passwordEncoder) {
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public EnrollmentResponse enroll(EnrollmentRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .filter(Student::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active student not found with id: " + request.getStudentId()));
        Course course = courseRepository.findById(request.getCourseId())
                .filter(value -> value.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published course not found with id: " + request.getCourseId()));

        var existing = enrollmentRepository.findByStudentIdAndCourseId(student.getId(), course.getId());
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

        CourseEnrollment enrollment = new CourseEnrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        return new EnrollmentResponse(enrollmentRepository.save(enrollment));
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getStudentEnrollments(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found with id: " + studentId);
        }
        return enrollmentRepository.findByStudentIdOrderByEnrolledAtDesc(studentId)
                .stream().map(EnrollmentResponse::new).toList();
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getCourseEnrollments(Long courseId) {
        if (!courseRepository.existsById(courseId)) {
            throw new ResourceNotFoundException("Course not found with id: " + courseId);
        }
        return enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(courseId)
                .stream().map(EnrollmentResponse::new).toList();
    }

    public EnrollmentResponse updateStatus(Long studentId, Long courseId, EnrollmentStatus status) {
        CourseEnrollment enrollment = enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Enrollment not found for student " + studentId + " and course " + courseId));
        enrollment.setStatus(status);
        return new EnrollmentResponse(enrollmentRepository.save(enrollment));
    }

    @Transactional(readOnly = true)
    public boolean isStudentEnrolledInCourse(Long studentId, Long courseId) {
        return enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId)
                .map(e -> e.getStatus() == EnrollmentStatus.ENROLLED)
                .orElse(false);
    }
}
