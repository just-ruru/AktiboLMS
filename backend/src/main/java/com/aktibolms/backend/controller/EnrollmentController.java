package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.EnrollmentRequest;
import com.aktibolms.backend.dto.response.EnrollmentResponse;
import com.aktibolms.backend.entity.EnrollmentStatus;
import com.aktibolms.backend.service.EnrollmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class EnrollmentController {
    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @PostMapping("/enrollments")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#request.studentId)")
    public ResponseEntity<EnrollmentResponse> enroll(@Valid @RequestBody EnrollmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(enrollmentService.enroll(request));
    }

    @GetMapping("/students/{studentId}/enrollments")
    @PreAuthorize("(hasRole('STUDENT') and @apiAccess.ownsUser(#studentId)) or hasRole('INSTRUCTOR')")
    public ResponseEntity<List<EnrollmentResponse>> getStudentEnrollments(@PathVariable Long studentId) {
        return ResponseEntity.ok(enrollmentService.getStudentEnrollments(studentId));
    }

    @GetMapping("/courses/{courseId}/enrollments")
    @PreAuthorize("hasRole('INSTRUCTOR') or (hasRole('STUDENT') and @apiAccess.isEnrolledInCourse(#courseId))")
    public ResponseEntity<List<EnrollmentResponse>> getCourseEnrollments(@PathVariable Long courseId) {
        return ResponseEntity.ok(enrollmentService.getCourseEnrollments(courseId));
    }

    @PatchMapping("/students/{studentId}/courses/{courseId}/enrollment")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<EnrollmentResponse> updateStatus(
            @PathVariable Long studentId,
            @PathVariable Long courseId,
            @RequestBody Map<String, String> body) {
        EnrollmentStatus status;
        try {
            status = EnrollmentStatus.valueOf(body.getOrDefault("status", "").trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Status must be ENROLLED, COMPLETED, or CANCELLED");
        }
        return ResponseEntity.ok(enrollmentService.updateStatus(studentId, courseId, status));
    }
}
