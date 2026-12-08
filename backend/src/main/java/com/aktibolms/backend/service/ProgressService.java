package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.ProgressRequest;
import com.aktibolms.backend.dto.response.ProgressResponse;
import com.aktibolms.backend.entity.*;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class ProgressService {
    private final StudentProgressRepository progressRepository;
    private final StudentRepository studentRepository;
    private final CourseModuleRepository moduleRepository;
    private final CourseRepository courseRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final QuizAttemptRepository attemptRepository;
    private final QuizRepository quizRepository;
    private final LessonRepository lessonRepository;
    private final StudentLessonProgressRepository lessonProgressRepository;

    public ProgressService(StudentProgressRepository progressRepository,
                           StudentRepository studentRepository,
                           CourseModuleRepository moduleRepository,
                           CourseRepository courseRepository,
                           CourseEnrollmentRepository enrollmentRepository,
                           QuizAttemptRepository attemptRepository,
                           QuizRepository quizRepository,
                           LessonRepository lessonRepository,
                           StudentLessonProgressRepository lessonProgressRepository) {
        this.progressRepository = progressRepository;
        this.studentRepository = studentRepository;
        this.moduleRepository = moduleRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attemptRepository = attemptRepository;
        this.quizRepository = quizRepository;
        this.lessonRepository = lessonRepository;
        this.lessonProgressRepository = lessonProgressRepository;
    }

    public ProgressResponse update(Long courseId, Long moduleId, ProgressRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .filter(Student::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active student not found"));
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        if (request.getStatus() == ProgressStatus.COMPLETED) {
            List<Lesson> publishedLessons = lessonRepository
                    .findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(module.getId());
            boolean allLessonsCompleted = publishedLessons.stream().allMatch(lesson ->
                    lessonProgressRepository.existsByStudentIdAndLessonId(student.getId(), lesson.getId()));
            if (!publishedLessons.isEmpty() && !allLessonsCompleted) {
                throw new IllegalArgumentException("Complete all published lessons before completing this module.");
            }
        }
        StudentProgress progress = progressRepository.findByStudentIdAndModuleId(student.getId(), module.getId())
                .orElseGet(() -> {
                    StudentProgress created = new StudentProgress();
                    created.setStudent(student);
                    created.setModule(module);
                    created.setStartedAt(LocalDateTime.now());
                    return created;
                });
        progress.setStatus(request.getStatus());
        if (request.getStatus() == ProgressStatus.COMPLETED) {
            progress.setCompletedAt(LocalDateTime.now());
        }
        if (progress.getStartedAt() == null) {
            progress.setStartedAt(LocalDateTime.now());
        }
        return new ProgressResponse(progressRepository.save(progress));
    }

    @Transactional(readOnly = true)
    public List<ProgressResponse> getStudentProgress(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found");
        }
        return progressRepository.findByStudentIdOrderByUpdatedAtDesc(studentId)
                .stream().map(ProgressResponse::new).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCourseAnalytics(Long courseId) {
        Course course = courseRepository.findById(courseId)
                .filter(value -> value.getStatus() != CourseStatus.ARCHIVED)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found"));
        List<com.aktibolms.backend.entity.CourseEnrollment> enrollments =
                enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(courseId);
        long completedEnrollments = enrollments.stream()
                .filter(value -> value.getStatus() == EnrollmentStatus.COMPLETED).count();
        long activeEnrollments = enrollments.stream()
                .filter(value -> value.getStatus() == EnrollmentStatus.ENROLLED).count();

        List<CourseModule> modules = moduleRepository.findByCourseIdAndIsArchivedFalseOrderBySequenceOrderAsc(courseId);
        List<Long> moduleIds = modules.stream().map(CourseModule::getId).toList();

        long completedModuleRecords = 0L;
        if (!moduleIds.isEmpty()) {
            List<StudentProgress> allProgress = progressRepository.findByModuleIdIn(moduleIds);
            completedModuleRecords = allProgress.stream()
                    .filter(value -> value.getStatus() == ProgressStatus.COMPLETED).count();
        }

        long attempts = 0L;
        if (!moduleIds.isEmpty()) {
            List<Quiz> allQuizzes = quizRepository.findByModuleIdIn(moduleIds);
            List<Long> quizIds = allQuizzes.stream()
                    .filter(Quiz::isPublished)
                    .map(Quiz::getId)
                    .toList();
            if (!quizIds.isEmpty()) {
                attempts = attemptRepository.findByQuizIdIn(quizIds).size();
            }
        }

        return Map.of(
                "courseId", course.getId(),
                "courseCode", course.getCourseCode(),
                "enrollmentCount", enrollments.size(),
                "activeEnrollmentCount", activeEnrollments,
                "completedEnrollmentCount", completedEnrollments,
                "moduleCompletionCount", completedModuleRecords,
                "quizAttemptCount", attempts
        );
    }
}
