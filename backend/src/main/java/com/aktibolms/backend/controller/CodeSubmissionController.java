package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.CodeSubmissionRequest;
import com.aktibolms.backend.dto.response.CodeSubmissionResponse;
import com.aktibolms.backend.service.CodeSubmissionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST endpoints for code submission; application services perform the use cases, and security rules enforce
 * access control.
 */
@RestController
public class CodeSubmissionController {
    private final CodeSubmissionService service;

    public CodeSubmissionController(CodeSubmissionService service) {
        this.service = service;
    }

    /**
     * Records the code submission for the student. Via <code>POST
     * /api/courses/{courseId}/modules/{moduleId}/submissions</code>.
     */
    @PostMapping("/api/courses/{courseId}/modules/{moduleId}/submissions")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#request.studentId) "
            + "and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<CodeSubmissionResponse> submit(
            @PathVariable Long courseId,
            @PathVariable Long moduleId,
            @Valid @RequestBody CodeSubmissionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.submit(courseId, moduleId, request));
    }

    /**
     * Lists code submissions for the specified student. Via <code>GET /api/students/{studentId}/submissions</code>.
     */
    @GetMapping("/api/students/{studentId}/submissions")
    @PreAuthorize("(hasRole('STUDENT') and @apiAccess.ownsUser(#studentId)) or hasRole('INSTRUCTOR')")
    public ResponseEntity<List<CodeSubmissionResponse>> getStudentSubmissions(
            @PathVariable Long studentId) {
        return ResponseEntity.ok(service.getStudentSubmissions(studentId));
    }
}
