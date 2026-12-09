package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.ActivityCompletionRequest;
import com.aktibolms.backend.service.LessonProgressService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/courses/{courseId}/modules/{moduleId}/lessons/{lessonId}")
public class LessonProgressController {
    private final LessonProgressService lessonProgressService;

    public LessonProgressController(LessonProgressService lessonProgressService) {
        this.lessonProgressService = lessonProgressService;
    }

    @GetMapping("/progress")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId) "
            + "and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<Map<String, Object>> getProgress(
            @PathVariable Long courseId,
            @PathVariable Long moduleId,
            @PathVariable Long lessonId,
            @RequestParam Long studentId) {
        return ResponseEntity.ok(lessonProgressService.getProgress(courseId, moduleId, lessonId, studentId));
    }

    @PostMapping("/blocks/{blockId}/completion")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#request.studentId) "
            + "and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<Map<String, Object>> completeBlock(
            @PathVariable Long courseId,
            @PathVariable Long moduleId,
            @PathVariable Long lessonId,
            @PathVariable Long blockId,
            @Valid @RequestBody ActivityCompletionRequest request) {
        return ResponseEntity.ok(lessonProgressService.completeBlock(
                courseId, moduleId, lessonId, blockId, request.getStudentId()));
    }
}
