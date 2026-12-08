package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.CourseAssignmentRequest;
import com.aktibolms.backend.dto.request.CourseRequest;
import com.aktibolms.backend.dto.response.CourseAssignmentResponse;
import com.aktibolms.backend.dto.response.CourseResponse;
import com.aktibolms.backend.service.CourseAssignmentService;
import com.aktibolms.backend.service.CourseService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import com.aktibolms.backend.security.ApiAccess;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/courses")
public class CourseController {

    private final CourseService courseService;
    private final CourseAssignmentService assignmentService;
    private final ApiAccess apiAccess;

    public CourseController(
            CourseService courseService,
            CourseAssignmentService assignmentService,
            ApiAccess apiAccess) {
        this.courseService = courseService;
        this.assignmentService = assignmentService;
        this.apiAccess = apiAccess;
    }

    @GetMapping("/{courseId}")
    public ResponseEntity<CourseResponse> getCourse(@PathVariable Long courseId) {
        return ResponseEntity.ok(courseService.getCourseById(courseId));
    }

    @GetMapping("/manage/{courseId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<CourseResponse> getCourseForManagement(@PathVariable Long courseId) {
        return ResponseEntity.ok(courseService.getManageCourseById(courseId, apiAccess.currentUserId()));
    }

    @GetMapping("/manage")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<Page<CourseResponse>> getCoursesForManagement(
            @PageableDefault(size = 100, sort = "createdAt",
                    direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(courseService.getInstructorCourses(apiAccess.currentUserId(), pageable));
    }

    @GetMapping
    public ResponseEntity<Page<CourseResponse>> getCourses(
            @PageableDefault(size = 20, sort = "createdAt",
                    direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(courseService.getPublishedCourses(pageable));
    }

    @PutMapping("/{courseId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<CourseResponse> updateCourse(
            @PathVariable Long courseId, @Valid @RequestBody CourseRequest request) {
        return ResponseEntity.ok(courseService.updateCourse(courseId, request, apiAccess.currentUserId()));
    }

    @DeleteMapping("/{courseId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.handlesCourse(#courseId)")
    public ResponseEntity<Map<String, String>> archiveCourse(@PathVariable Long courseId) {
        courseService.archiveCourse(courseId, apiAccess.currentUserId());
        return ResponseEntity.ok(Map.of("message", "Course archived successfully", "id", courseId.toString()));
    }

    @PostMapping("/{courseId}/assignments")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<CourseAssignmentResponse> assignInstructor(
            @PathVariable Long courseId, @Valid @RequestBody CourseAssignmentRequest request) {
        courseService.getCourseById(courseId);
        request.setInstructorId(apiAccess.currentUserId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(assignmentService.assignInstructor(courseId, request));
    }

    @GetMapping("/{courseId}/assignments")
    public ResponseEntity<List<CourseAssignmentResponse>> getAssignments(@PathVariable Long courseId) {
        return ResponseEntity.ok(assignmentService.getAssignments(courseId));
    }

    @DeleteMapping("/{courseId}/assignments/{assignmentId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsAssignment(#assignmentId)")
    public ResponseEntity<Map<String, String>> removeAssignment(
            @PathVariable Long courseId, @PathVariable Long assignmentId) {
        assignmentService.removeAssignment(courseId, assignmentId, apiAccess.currentUserId());
        return ResponseEntity.ok(Map.of(
                "message", "Instructor assignment removed successfully",
                "id", assignmentId.toString()
        ));
    }

    @GetMapping("/assignments")
    public ResponseEntity<List<CourseAssignmentResponse>> getAllAssignments() {
        return ResponseEntity.ok(assignmentService.getAllAssignments());
    }

    @GetMapping("/assignments/mine")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<List<CourseAssignmentResponse>> getMyAssignments() {
        return ResponseEntity.ok(assignmentService.getInstructorAssignments(apiAccess.currentUserId()));
    }

    @PostMapping("/assignments")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<CourseAssignmentResponse> assignInstructorCompat(
            @Valid @RequestBody Map<String, Object> body) {
        Long courseId = toLong(body.get("courseId"));
        courseService.getCourseById(courseId);
        CourseAssignmentRequest request = new CourseAssignmentRequest();
        request.setInstructorId(apiAccess.currentUserId());
        request.setSemester((String) body.get("semester"));
        request.setAcademicYear((String) body.get("academicYear"));
        request.setSection((String) body.get("section"));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(assignmentService.assignInstructor(courseId, request));
    }

    @DeleteMapping("/assignments")
    @PreAuthorize("hasRole('INSTRUCTOR')")
    public ResponseEntity<Map<String, String>> removeAssignmentCompat(
            @RequestBody Map<String, Object> body) {
        Long courseId = toLong(body.get("courseId"));
        Long assignmentId = toLong(body.get("id"));
        assignmentService.removeAssignment(courseId, assignmentId, apiAccess.currentUserId());
        return ResponseEntity.ok(Map.of(
                "message", "Instructor assignment removed successfully",
                "id", assignmentId.toString()
        ));
    }

    private Long toLong(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        if (value instanceof String text) {
            try {
                return Long.parseLong(text);
            } catch (NumberFormatException ignored) {
            }
        }
        throw new IllegalArgumentException("A valid courseId and instructorId/id are required");
    }
}
