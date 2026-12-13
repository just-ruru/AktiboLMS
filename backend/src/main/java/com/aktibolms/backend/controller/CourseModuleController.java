package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.CourseModuleRequest;
import com.aktibolms.backend.dto.response.CourseModuleResponse;
import com.aktibolms.backend.security.ApiAccess;
import com.aktibolms.backend.service.CourseModuleService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Map;

/**
 * REST endpoints for course module; application services perform the use cases, and security rules enforce access
 * control.
 */
@RestController
@RequestMapping("/api/courses/{courseId}/modules")
public class CourseModuleController {

    private final CourseModuleService moduleService;
    private final ApiAccess apiAccess;

    public CourseModuleController(CourseModuleService moduleService, ApiAccess apiAccess) {
        this.moduleService = moduleService;
        this.apiAccess = apiAccess;
    }

    /**
     * Creates a course module using the validated request. Via <code>POST /api/courses/{courseId}/modules</code>.
     */
    @PostMapping
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<CourseModuleResponse> createModule(
            @PathVariable Long courseId, @Valid @RequestBody CourseModuleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(moduleService.createModule(courseId, request, apiAccess.currentUserId()));
    }

    /**
     * Returns the requested course module data. Via <code>GET /api/courses/{courseId}/modules</code>.
     */
    @GetMapping
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.isEnrolledInCourse(#courseId)")
    public ResponseEntity<List<CourseModuleResponse>> getModules(@PathVariable Long courseId) {
        return ResponseEntity.ok(moduleService.getPublishedModules(courseId, apiAccess.currentUserId()));
    }

    /**
     * Lists course module records for instructor management. Via <code>GET
     * /api/courses/{courseId}/modules/manage</code>.
     */
    @GetMapping("/manage")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<List<CourseModuleResponse>> getModulesForManagement(@PathVariable Long courseId) {
        return ResponseEntity.ok(moduleService.getManageModules(courseId, apiAccess.currentUserId()));
    }

    /**
     * Returns the requested course module data. Via <code>GET /api/courses/{courseId}/modules/{moduleId}</code>.
     */
    @GetMapping("/{moduleId}")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<CourseModuleResponse> getModule(
            @PathVariable Long courseId, @PathVariable Long moduleId) {
        return ResponseEntity.ok(moduleService.getModule(courseId, moduleId));
    }

    /**
     * Updates the specified course module. Via <code>PUT /api/courses/{courseId}/modules/{moduleId}</code>.
     */
    @PutMapping("/{moduleId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<CourseModuleResponse> updateModule(
            @PathVariable Long courseId,
            @PathVariable Long moduleId,
            @Valid @RequestBody CourseModuleRequest request) {
        return ResponseEntity.ok(moduleService.updateModule(
                courseId, moduleId, request, apiAccess.currentUserId()));
    }

    /**
     * Archives the specified course module while preserving its history. Via <code>DELETE
     * /api/courses/{courseId}/modules/{moduleId}</code>.
     */
    @DeleteMapping("/{moduleId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<Map<String, String>> archiveModule(
            @PathVariable Long courseId, @PathVariable Long moduleId) {
        moduleService.archiveModule(courseId, moduleId, apiAccess.currentUserId());
        return ResponseEntity.ok(Map.of("message", "Module archived successfully", "id", moduleId.toString()));
    }
}
