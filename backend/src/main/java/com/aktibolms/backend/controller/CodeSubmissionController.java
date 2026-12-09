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

@RestController
public class CodeSubmissionController {
    private final CodeSubmissionService service;

    public CodeSubmissionController(CodeSubmissionService service) {
        this.service = service;
    }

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

    @GetMapping("/api/students/{studentId}/submissions")
    @PreAuthorize("(hasRole('STUDENT') and @apiAccess.ownsUser(#studentId)) or hasRole('INSTRUCTOR')")
    public ResponseEntity<List<CodeSubmissionResponse>> getStudentSubmissions(
            @PathVariable Long studentId) {
        return ResponseEntity.ok(service.getStudentSubmissions(studentId));
    }
}
