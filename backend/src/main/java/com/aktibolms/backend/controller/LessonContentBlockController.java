package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.ContentBlockRequest;
import com.aktibolms.backend.dto.response.ContentBlockResponse;
import com.aktibolms.backend.service.LessonContentBlockService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/courses/{courseId}/modules/{moduleId}")
public class LessonContentBlockController {
    private final LessonContentBlockService service;

    public LessonContentBlockController(LessonContentBlockService service) {
        this.service = service;
    }

    @PostMapping("/blocks")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<ContentBlockResponse> create(
            @PathVariable Long courseId, @PathVariable Long moduleId,
            @Valid @RequestBody ContentBlockRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(courseId, moduleId, request));
    }

    @GetMapping("/blocks")
    public ResponseEntity<List<ContentBlockResponse>> list(
            @PathVariable Long courseId, @PathVariable Long moduleId) {
        return ResponseEntity.ok(service.listPublished(courseId, moduleId));
    }

    @GetMapping("/blocks/manage")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<List<ContentBlockResponse>> listForManagement(
            @PathVariable Long courseId, @PathVariable Long moduleId) {
        return ResponseEntity.ok(service.listForManagement(courseId, moduleId));
    }

    @GetMapping("/lessons/{lessonId}/blocks")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId)")
    public ResponseEntity<List<ContentBlockResponse>> listPublishedForLesson(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long lessonId,
            @RequestParam Long studentId) {
        return ResponseEntity.ok(service.listPublishedForLesson(courseId, moduleId, lessonId, studentId));
    }

    @GetMapping("/lessons/{lessonId}/blocks/manage")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<List<ContentBlockResponse>> listForLessonManagement(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long lessonId) {
        return ResponseEntity.ok(service.listForLessonManagement(courseId, moduleId, lessonId));
    }

    @GetMapping("/blocks/{blockId}")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId)")
    public ResponseEntity<ContentBlockResponse> get(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long blockId,
            @RequestParam Long studentId) {
        return ResponseEntity.ok(service.get(courseId, moduleId, blockId, studentId));
    }

    @PutMapping("/blocks/{blockId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<ContentBlockResponse> update(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long blockId,
            @Valid @RequestBody ContentBlockRequest request) {
        return ResponseEntity.ok(service.update(courseId, moduleId, blockId, request));
    }

    @DeleteMapping("/blocks/{blockId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<Map<String, String>> delete(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long blockId) {
        service.delete(courseId, moduleId, blockId);
        return ResponseEntity.ok(Map.of("message", "Content block deleted", "id", blockId.toString()));
    }
}
