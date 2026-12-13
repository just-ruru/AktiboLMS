package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.ContentBlockRequest;
import com.aktibolms.backend.dto.response.ContentBlockResponse;
import com.aktibolms.backend.security.ApiAccess;
import com.aktibolms.backend.service.LessonContentBlockService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Map;

/**
 * REST endpoints for lesson content block; application services perform the use cases, and security rules enforce
 * access control.
 */
@RestController
@RequestMapping("/api/courses/{courseId}/modules/{moduleId}")
public class LessonContentBlockController {
    private final LessonContentBlockService service;
    private final ApiAccess apiAccess;

    public LessonContentBlockController(LessonContentBlockService service, ApiAccess apiAccess) {
        this.service = service;
        this.apiAccess = apiAccess;
    }

    /**
     * Creates a lesson content block using the validated request. Via <code>POST
     * /api/courses/{courseId}/modules/{moduleId}/blocks</code>.
     */
    @PostMapping("/blocks")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<ContentBlockResponse> create(
            @PathVariable Long courseId, @PathVariable Long moduleId,
            @Valid @RequestBody ContentBlockRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(courseId, moduleId, request));
    }

    /**
     * Returns the requested lesson content block data. Via <code>GET
     * /api/courses/{courseId}/modules/{moduleId}/blocks</code>.
     */
    @GetMapping("/blocks")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<List<ContentBlockResponse>> list(
            @PathVariable Long courseId, @PathVariable Long moduleId) {
        return ResponseEntity.ok(service.listPublished(courseId, moduleId, apiAccess.currentUserId()));
    }

    /**
     * Lists learning content for instructor management. Via <code>GET
     * /api/courses/{courseId}/modules/{moduleId}/blocks/manage</code>.
     */
    @GetMapping("/blocks/manage")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<List<ContentBlockResponse>> listForManagement(
            @PathVariable Long courseId, @PathVariable Long moduleId) {
        return ResponseEntity.ok(service.listForManagement(courseId, moduleId));
    }

    /**
     * Returns the requested lesson content block data. Via <code>GET
     * /api/courses/{courseId}/modules/{moduleId}/lessons/{lessonId}/blocks</code>.
     */
    @GetMapping("/lessons/{lessonId}/blocks")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId) "
            + "and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<List<ContentBlockResponse>> listPublishedForLesson(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long lessonId,
            @RequestParam Long studentId) {
        return ResponseEntity.ok(service.listPublishedForLesson(courseId, moduleId, lessonId, studentId));
    }

    /**
     * Lists lesson content block records for instructor management. Via <code>GET
     * /api/courses/{courseId}/modules/{moduleId}/lessons/{lessonId}/blocks/manage</code>.
     */
    @GetMapping("/lessons/{lessonId}/blocks/manage")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<List<ContentBlockResponse>> listForLessonManagement(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long lessonId) {
        return ResponseEntity.ok(service.listForLessonManagement(courseId, moduleId, lessonId));
    }

    /**
     * Returns the requested lesson content block data. Via <code>GET
     * /api/courses/{courseId}/modules/{moduleId}/blocks/{blockId}</code>.
     */
    @GetMapping("/blocks/{blockId}")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId) "
            + "and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<ContentBlockResponse> get(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long blockId,
            @RequestParam Long studentId) {
        return ResponseEntity.ok(service.get(courseId, moduleId, blockId, studentId));
    }

    /**
     * Updates the specified lesson content block. Via <code>PUT
     * /api/courses/{courseId}/modules/{moduleId}/blocks/{blockId}</code>.
     */
    @PutMapping("/blocks/{blockId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<ContentBlockResponse> update(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long blockId,
            @Valid @RequestBody ContentBlockRequest request) {
        return ResponseEntity.ok(service.update(courseId, moduleId, blockId, request));
    }

    /**
     * Removes the specified lesson content block through its lifecycle rules. Via <code>DELETE
     * /api/courses/{courseId}/modules/{moduleId}/blocks/{blockId}</code>.
     */
    @DeleteMapping("/blocks/{blockId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<Map<String, String>> delete(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long blockId) {
        service.delete(courseId, moduleId, blockId);
        return ResponseEntity.ok(Map.of("message", "Content block deleted", "id", blockId.toString()));
    }
}
