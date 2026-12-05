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
@RequestMapping("/api/courses/{courseId}/modules/{moduleId}/blocks")
public class LessonContentBlockController {
    private final LessonContentBlockService service;

    public LessonContentBlockController(LessonContentBlockService service) {
        this.service = service;
    }

    @PostMapping
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<ContentBlockResponse> create(
            @PathVariable Long courseId, @PathVariable Long moduleId,
            @Valid @RequestBody ContentBlockRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(courseId, moduleId, request));
    }

    @GetMapping
    public ResponseEntity<List<ContentBlockResponse>> list(
            @PathVariable Long courseId, @PathVariable Long moduleId) {
        return ResponseEntity.ok(service.listPublished(courseId, moduleId));
    }

    @GetMapping("/manage")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<List<ContentBlockResponse>> listForManagement(
            @PathVariable Long courseId, @PathVariable Long moduleId) {
        return ResponseEntity.ok(service.listForManagement(courseId, moduleId));
    }

    @GetMapping("/{blockId}")
    public ResponseEntity<ContentBlockResponse> get(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long blockId) {
        return ResponseEntity.ok(service.get(courseId, moduleId, blockId));
    }

    @PutMapping("/{blockId}")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<ContentBlockResponse> update(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long blockId,
            @Valid @RequestBody ContentBlockRequest request) {
        return ResponseEntity.ok(service.update(courseId, moduleId, blockId, request));
    }

    @DeleteMapping("/{blockId}")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<Map<String, String>> delete(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long blockId) {
        service.delete(courseId, moduleId, blockId);
        return ResponseEntity.ok(Map.of("message", "Content block deleted", "id", blockId.toString()));
    }
}
