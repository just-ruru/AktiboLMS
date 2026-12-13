package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.LessonRequest;
import com.aktibolms.backend.dto.response.LessonResponse;
import com.aktibolms.backend.service.LessonService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST endpoints for lesson; application services perform the use cases, and security rules enforce access
 * control.
 */
@RestController
@RequestMapping("/api/courses/{courseId}/modules/{moduleId}/lessons")
public class LessonController {
    private final LessonService lessonService;

    public LessonController(LessonService lessonService) {
        this.lessonService = lessonService;
    }

    /**
     * Creates a lesson using the validated request. Via <code>POST
     * /api/courses/{courseId}/modules/{moduleId}/lessons</code>.
     */
    @PostMapping
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<LessonResponse> create(
            @PathVariable Long courseId,
            @PathVariable Long moduleId,
            @Valid @RequestBody LessonRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(lessonService.create(courseId, moduleId, request));
    }

    /**
     * Lists published learning content available to the specified student. Via <code>GET
     * /api/courses/{courseId}/modules/{moduleId}/lessons</code>.
     */
    @GetMapping
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId) "
            + "and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<List<LessonResponse>> listPublished(
            @PathVariable Long courseId, @PathVariable Long moduleId, @RequestParam Long studentId) {
        return ResponseEntity.ok(lessonService.listPublished(courseId, moduleId, studentId));
    }

    /**
     * Lists learning content for instructor management. Via <code>GET
     * /api/courses/{courseId}/modules/{moduleId}/lessons/manage</code>.
     */
    @GetMapping("/manage")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<List<LessonResponse>> listForManagement(
            @PathVariable Long courseId, @PathVariable Long moduleId) {
        return ResponseEntity.ok(lessonService.listForManagement(courseId, moduleId));
    }

    /**
     * Returns the requested published learning content after applying student access rules. Via <code>GET
     * /api/courses/{courseId}/modules/{moduleId}/lessons/{lessonId}</code>.
     */
    @GetMapping("/{lessonId}")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId) "
            + "and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<LessonResponse> getPublished(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long lessonId,
            @RequestParam Long studentId) {
        return ResponseEntity.ok(lessonService.getPublished(courseId, moduleId, lessonId, studentId));
    }

    /**
     * Updates the specified lesson. Via <code>PUT
     * /api/courses/{courseId}/modules/{moduleId}/lessons/{lessonId}</code>.
     */
    @PutMapping("/{lessonId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<LessonResponse> update(
            @PathVariable Long courseId,
            @PathVariable Long moduleId,
            @PathVariable Long lessonId,
            @Valid @RequestBody LessonRequest request) {
        return ResponseEntity.ok(lessonService.update(courseId, moduleId, lessonId, request));
    }

    /**
     * Removes the specified lesson through its lifecycle rules. Via <code>DELETE
     * /api/courses/{courseId}/modules/{moduleId}/lessons/{lessonId}</code>.
     */
    @DeleteMapping("/{lessonId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<Map<String, String>> delete(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long lessonId) {
        lessonService.delete(courseId, moduleId, lessonId);
        return ResponseEntity.ok(Map.of("message", "Lesson deleted", "id", lessonId.toString()));
    }
}
