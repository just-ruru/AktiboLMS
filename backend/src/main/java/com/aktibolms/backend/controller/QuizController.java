package com.aktibolms.backend.controller;

import com.aktibolms.backend.dto.request.QuizRequest;
import com.aktibolms.backend.dto.request.QuizSubmissionRequest;
import com.aktibolms.backend.dto.response.QuizAttemptResponse;
import com.aktibolms.backend.dto.response.QuizResponse;
import com.aktibolms.backend.security.ApiAccess;
import com.aktibolms.backend.service.QuizService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Map;

@RestController
public class QuizController {
    private final QuizService quizService;
    private final ApiAccess apiAccess;

    public QuizController(QuizService quizService, ApiAccess apiAccess) {
        this.quizService = quizService;
        this.apiAccess = apiAccess;
    }

    @PostMapping("/api/courses/{courseId}/modules/{moduleId}/quizzes")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<QuizResponse> create(@PathVariable Long courseId, @PathVariable Long moduleId,
                                      @Valid @RequestBody QuizRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(quizService.create(courseId, moduleId, request));
    }

    @PutMapping("/api/courses/{courseId}/modules/{moduleId}/quizzes/{quizId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<QuizResponse> update(
            @PathVariable Long courseId,
            @PathVariable Long moduleId,
            @PathVariable Long quizId,
            @Valid @RequestBody QuizRequest request) {
        return ResponseEntity.ok(quizService.update(courseId, moduleId, quizId, request));
    }

    @DeleteMapping("/api/courses/{courseId}/modules/{moduleId}/quizzes/{quizId}")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<Map<String, String>> delete(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long quizId) {
        quizService.delete(courseId, moduleId, quizId);
        return ResponseEntity.ok(Map.of("message", "Quiz deleted", "id", quizId.toString()));
    }

    @GetMapping("/api/courses/{courseId}/modules/{moduleId}/quizzes")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<List<QuizResponse>> list(@PathVariable Long courseId, @PathVariable Long moduleId) {
        return ResponseEntity.ok(quizService.list(courseId, moduleId, apiAccess.currentUserId()));
    }

    @GetMapping("/api/courses/{courseId}/modules/{moduleId}/quizzes/manage")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<List<QuizResponse>> listForManagement(
            @PathVariable Long courseId, @PathVariable Long moduleId) {
        return ResponseEntity.ok(quizService.listForManagement(courseId, moduleId));
    }

    @GetMapping("/api/courses/{courseId}/modules/{moduleId}/lessons/{lessonId}/quizzes")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId) "
            + "and @apiAccess.canAccessModule(#courseId, #moduleId)")
    public ResponseEntity<List<QuizResponse>> listPublishedForLesson(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long lessonId,
            @RequestParam Long studentId) {
        return ResponseEntity.ok(quizService.listPublishedForLesson(courseId, moduleId, lessonId, studentId));
    }

    @GetMapping("/api/courses/{courseId}/modules/{moduleId}/lessons/{lessonId}/quizzes/manage")
    @PreAuthorize("hasRole('INSTRUCTOR') and @apiAccess.ownsModule(#courseId, #moduleId)")
    public ResponseEntity<List<QuizResponse>> listForLessonManagement(
            @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long lessonId) {
        return ResponseEntity.ok(quizService.listForLessonManagement(courseId, moduleId, lessonId));
    }

    @GetMapping("/api/quizzes/{quizId}")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId)")
    public ResponseEntity<QuizResponse> get(@PathVariable Long quizId, @RequestParam Long studentId) {
        return ResponseEntity.ok(quizService.get(quizId, studentId));
    }

    @PostMapping("/api/quizzes/{quizId}/attempts")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#request.studentId)")
    public ResponseEntity<Map<String, Object>> submit(
            @PathVariable Long quizId, @Valid @RequestBody QuizSubmissionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(quizService.submit(quizId, request));
    }

    @GetMapping("/api/students/{studentId}/quiz-attempts")
    @PreAuthorize("hasRole('STUDENT') and @apiAccess.ownsUser(#studentId)")
    public ResponseEntity<List<QuizAttemptResponse>> getStudentQuizAttempts(@PathVariable Long studentId) {
        return ResponseEntity.ok(quizService.getStudentQuizAttempts(studentId));
    }
}
