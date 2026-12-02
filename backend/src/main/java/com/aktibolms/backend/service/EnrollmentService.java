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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class EnrollmentService {
    private final CourseEnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;

    public EnrollmentService(CourseEnrollmentRepository enrollmentRepository,
                             StudentRepository studentRepository,
                             CourseRepository courseRepository) {
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
    }

    public EnrollmentResponse enroll(EnrollmentRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .filter(Student::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active student not found with id: " + request.getStudentId()));
        Course course = courseRepository.findById(request.getCourseId())
                .filter(value -> value.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published course not found with id: " + request.getCourseId()));

        return enrollmentRepository.findByStudentIdAndCourseId(student.getId(), course.getId())
                .map(existing -> {
                    existing.setStatus(EnrollmentStatus.ENROLLED);
                    return new EnrollmentResponse(enrollmentRepository.save(existing));
                })
                .orElseGet(() -> {
                    CourseEnrollment enrollment = new CourseEnrollment();
                    enrollment.setStudent(student);
                    enrollment.setCourse(course);
                    return new EnrollmentResponse(enrollmentRepository.save(enrollment));
                });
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
}
