package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.ProgressRequest;
import com.aktibolms.backend.dto.response.ProgressResponse;
import com.aktibolms.backend.security.ApiAccess;
import com.aktibolms.backend.service.ProgressService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Map;

@RestController
public class ProgressController {
    private final ProgressService progressService;
    private final ApiAccess apiAccess;

    public ProgressController(ProgressService progressService, ApiAccess apiAccess) {
        this.progressService = progressService;
        this.apiAccess = apiAccess;
    }

    @PutMapping("/api/courses/{courseId}/modules/{moduleId}/progress")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#request.studentId)")
    public ResponseEntity<ProgressResponse> update(
            @PathVariable Long courseId, @PathVariable Long moduleId,
            @Valid @RequestBody ProgressRequest request) {
        return ResponseEntity.ok(progressService.update(courseId, moduleId, request));
    }

    @GetMapping("/api/students/{studentId}/progress")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId)")
    public ResponseEntity<List<ProgressResponse>> getStudentProgress(@PathVariable Long studentId) {
        return ResponseEntity.ok(progressService.getStudentProgress(studentId));
    }

    @GetMapping("/api/courses/{courseId}/analytics")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<Map<String, Object>> getCourseAnalytics(@PathVariable Long courseId) {
        return ResponseEntity.ok(progressService.getCourseAnalytics(courseId, apiAccess.currentUserId()));
    }
}
