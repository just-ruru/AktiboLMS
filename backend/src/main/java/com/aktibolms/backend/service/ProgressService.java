package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.ProgressRequest;
import com.aktibolms.backend.dto.response.ProgressResponse;
import com.aktibolms.backend.entity.*;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.LinkedHashMap;
import java.util.stream.Collectors;

/**
 * Application service for progress use cases, coordinating persistence and domain rules.
 */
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
    private final LessonAccessService lessonAccessService;
    private final CourseAssignmentService assignmentService;

    public ProgressService(StudentProgressRepository progressRepository,
                           StudentRepository studentRepository,
                           CourseModuleRepository moduleRepository,
                           CourseRepository courseRepository,
                           CourseEnrollmentRepository enrollmentRepository,
                           QuizAttemptRepository attemptRepository,
                           QuizRepository quizRepository,
                           LessonRepository lessonRepository,
                           StudentLessonProgressRepository lessonProgressRepository,
                           LessonAccessService lessonAccessService,
                           CourseAssignmentService assignmentService) {
        this.progressRepository = progressRepository;
        this.studentRepository = studentRepository;
        this.moduleRepository = moduleRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attemptRepository = attemptRepository;
        this.quizRepository = quizRepository;
        this.lessonRepository = lessonRepository;
        this.lessonProgressRepository = lessonProgressRepository;
        this.lessonAccessService = lessonAccessService;
        this.assignmentService = assignmentService;
    }

    /**
     * Updates the student's progress for the specified module.
     */
    public ProgressResponse update(Long courseId, Long moduleId, ProgressRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .filter(Student::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active student not found"));
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        lessonAccessService.ensureModuleAccess(courseId, moduleId, student.getId());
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

    /**
     * Lists progress records for the specified student.
     */
    @Transactional(readOnly = true)
    public List<ProgressResponse> getStudentProgress(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found");
        }
        return progressRepository.findByStudentIdOrderByUpdatedAtDesc(studentId)
                .stream().map(ProgressResponse::new).toList();
    }

    /**
     * Returns progress analytics for the specified course and instructor.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getCourseAnalytics(Long courseId, Long instructorId) {
        Course course = courseRepository.findById(courseId)
                .filter(value -> value.getStatus() != CourseStatus.ARCHIVED)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found"));
        List<CourseModule> modules = moduleRepository
                .findByCourseIdAndInstructorIdAndIsArchivedFalseOrderBySequenceOrderAsc(courseId, instructorId);
        if (!assignmentService.isInstructorAssigned(instructorId, courseId)) {
            throw new ResourceNotFoundException("Course not found in this instructor's assignments");
        }
        List<CourseEnrollment> enrollments = enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(courseId)
                .stream()
                .filter(enrollment -> enrollment.getAssignment() != null
                        && enrollment.getAssignment().isActive()
                        && enrollment.getAssignment().getInstructor().getId().equals(instructorId)
                        && enrollment.getStatus() != EnrollmentStatus.CANCELLED)
                .toList();
        long completedEnrollments = enrollments.stream()
                .filter(value -> value.getStatus() == EnrollmentStatus.COMPLETED).count();
        long activeEnrollments = enrollments.stream()
                .filter(value -> value.getStatus() == EnrollmentStatus.ENROLLED)
                .count();
        long unassignedEnrollmentCount = enrollmentRepository.findByCourseIdAndAssignmentIsNull(courseId).stream()
                .filter(enrollment -> enrollment.getStatus() != EnrollmentStatus.CANCELLED)
                .count();
        List<Long> moduleIds = modules.stream().map(CourseModule::getId).toList();
        List<CourseModule> publishedModules = modules.stream().filter(CourseModule::isPublished).toList();
        Set<Long> publishedModuleIds = publishedModules.stream().map(CourseModule::getId).collect(Collectors.toSet());
        Set<Long> enrolledStudentIds = enrollments.stream()
                .map(enrollment -> enrollment.getStudent().getId())
                .collect(Collectors.toSet());

        List<StudentProgress> allProgress = moduleIds.isEmpty()
                ? List.of()
                : progressRepository.findByModuleIdIn(moduleIds).stream()
                        .filter(value -> enrolledStudentIds.contains(value.getStudent().getId())
                                && publishedModuleIds.contains(value.getModule().getId()))
                        .toList();
        long completedModuleRecords = allProgress.stream()
                .filter(value -> value.getStatus() == ProgressStatus.COMPLETED)
                .count();

        List<Quiz> quizzes = moduleIds.isEmpty()
                ? List.of()
                : quizRepository.findByModuleIdIn(moduleIds).stream().filter(Quiz::isPublished).toList();
        List<Long> quizIds = quizzes.stream().map(Quiz::getId).toList();
        List<QuizAttempt> attempts = quizIds.isEmpty()
                ? List.of()
                : attemptRepository.findByQuizIdIn(quizIds).stream()
                        .filter(attempt -> enrollments.stream().anyMatch(enrollment ->
                                enrollment.getStudent().getId().equals(attempt.getStudent().getId())))
                        .toList();

        List<Map<String, Object>> learners = new ArrayList<>();
        double progressPercentTotal = 0;
        double scorePercentTotal = 0;
        long learnersWithScores = 0;
        for (CourseEnrollment enrollment : enrollments) {
            Long studentId = enrollment.getStudent().getId();
            List<StudentProgress> studentProgress = allProgress.stream()
                    .filter(progress -> progress.getStudent().getId().equals(studentId)
                            && publishedModuleIds.contains(progress.getModule().getId()))
                    .toList();
            long completedModules = studentProgress.stream()
                    .filter(progress -> progress.getStatus() == ProgressStatus.COMPLETED)
                    .count();
            double progressPercent = publishedModules.isEmpty()
                    ? 0
                    : completedModules * 100.0 / publishedModules.size();
            progressPercentTotal += progressPercent;

            List<QuizAttempt> studentAttempts = attempts.stream()
                    .filter(attempt -> attempt.getStudent().getId().equals(studentId))
                    .toList();
            double scorePercent = averageScore(studentAttempts);
            if (!studentAttempts.isEmpty()) {
                scorePercentTotal += scorePercent;
                learnersWithScores++;
            }

            LocalDateTime lastActive = studentProgress.stream()
                    .map(StudentProgress::getUpdatedAt)
                    .filter(value -> value != null)
                    .max(LocalDateTime::compareTo)
                    .orElse(null);
            LocalDateTime latestQuiz = studentAttempts.stream()
                    .map(QuizAttempt::getSubmittedAt)
                    .filter(value -> value != null)
                    .max(LocalDateTime::compareTo)
                    .orElse(null);
            if (latestQuiz != null && (lastActive == null || latestQuiz.isAfter(lastActive))) {
                lastActive = latestQuiz;
            }

            Map<String, Object> learner = new LinkedHashMap<>();
            learner.put("studentId", studentId);
            learner.put("studentName", enrollment.getStudent().getFirstName()
                    + " " + enrollment.getStudent().getLastName());
            learner.put("studentCode", enrollment.getStudent().getStudentId());
            learner.put("assignmentId", enrollment.getAssignment().getId());
            learner.put("section", enrollment.getAssignment().getSection());
            learner.put("semester", enrollment.getAssignment().getSemester());
            learner.put("academicYear", enrollment.getAssignment().getAcademicYear());
            learner.put("enrollmentStatus", enrollment.getStatus());
            learner.put("completedModules", completedModules);
            learner.put("totalModules", publishedModules.size());
            learner.put("progressPercent", Math.round(progressPercent));
            learner.put("quizAveragePercent", studentAttempts.isEmpty() ? null : Math.round(scorePercent));
            learner.put("quizAttemptCount", studentAttempts.size());
            learner.put("lastActive", lastActive);
            learners.add(learner);
        }

        List<Map<String, Object>> quizPerformance = quizzes.stream().map(quiz -> {
            List<QuizAttempt> quizAttempts = attempts.stream()
                    .filter(attempt -> attempt.getQuiz().getId().equals(quiz.getId()))
                    .toList();
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("quizId", quiz.getId());
            result.put("title", quiz.getTitle());
            result.put("attemptCount", quizAttempts.size());
            result.put("averageScorePercent",
                    quizAttempts.isEmpty() ? null : Math.round(averageScore(quizAttempts)));
            result.put("passCount", quizAttempts.stream().filter(QuizAttempt::isPassed).count());
            return result;
        }).toList();

        Map<String, Object> analytics = new LinkedHashMap<>();
        analytics.put("courseId", course.getId());
        analytics.put("courseCode", course.getCourseCode());
        analytics.put("enrollmentCount", enrollments.size());
        analytics.put("activeEnrollmentCount", activeEnrollments);
        analytics.put("completedEnrollmentCount", completedEnrollments);
        analytics.put("unassignedEnrollmentCount", unassignedEnrollmentCount);
        analytics.put("moduleCompletionCount", completedModuleRecords);
        analytics.put("publishedModuleCount", publishedModules.size());
        analytics.put("averageProgressPercent", enrollments.isEmpty()
                ? 0 : Math.round(progressPercentTotal / enrollments.size()));
        analytics.put("averageQuizScorePercent", learnersWithScores == 0
                ? 0 : Math.round(scorePercentTotal / learnersWithScores));
        analytics.put("quizAttemptCount", attempts.size());
        analytics.put("learners", learners);
        analytics.put("quizPerformance", quizPerformance);
        return analytics;
    }

    private double averageScore(List<QuizAttempt> attempts) {
        return attempts.stream()
                .filter(attempt -> attempt.getTotalQuestions() != null && attempt.getTotalQuestions() > 0)
                .mapToDouble(attempt -> attempt.getScore() * 100.0 / attempt.getTotalQuestions())
                .average()
                .orElse(0);
    }

}
