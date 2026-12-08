package com.aktibolms.backend.service;

import com.aktibolms.backend.entity.*;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class LessonProgressService {
    private final LessonAccessService accessService;
    private final LessonRepository lessonRepository;
    private final LessonContentBlockRepository blockRepository;
    private final QuizRepository quizRepository;
    private final StudentRepository studentRepository;
    private final StudentActivityProgressRepository activityProgressRepository;
    private final StudentLessonProgressRepository lessonProgressRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final CodeSubmissionRepository codeSubmissionRepository;
    private final StudentProgressRepository moduleProgressRepository;

    public LessonProgressService(
            LessonAccessService accessService,
            LessonRepository lessonRepository,
            LessonContentBlockRepository blockRepository,
            QuizRepository quizRepository,
            StudentRepository studentRepository,
            StudentActivityProgressRepository activityProgressRepository,
            StudentLessonProgressRepository lessonProgressRepository,
            QuizAttemptRepository quizAttemptRepository,
            CodeSubmissionRepository codeSubmissionRepository,
            StudentProgressRepository moduleProgressRepository) {
        this.accessService = accessService;
        this.lessonRepository = lessonRepository;
        this.blockRepository = blockRepository;
        this.quizRepository = quizRepository;
        this.studentRepository = studentRepository;
        this.activityProgressRepository = activityProgressRepository;
        this.lessonProgressRepository = lessonProgressRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.codeSubmissionRepository = codeSubmissionRepository;
        this.moduleProgressRepository = moduleProgressRepository;
    }

    public Map<String, Object> completeBlock(
            Long courseId, Long moduleId, Long lessonId, Long blockId, Long studentId) {
        Lesson lesson = accessService.findPublishedLesson(courseId, moduleId, lessonId);
        accessService.ensureAccess(lesson, studentId);
        LessonContentBlock block = blockRepository.findByIdAndModuleId(blockId, moduleId)
                .filter(value -> value.getLesson() != null && value.getLesson().getId().equals(lessonId))
                .filter(LessonContentBlock::isPublished)
                .orElseThrow(() -> new ResourceNotFoundException("Published lesson activity not found"));
        Student student = findActiveStudent(studentId);

        if (block.getBlockType() == ContentBlockType.CODE
                && !codeActivityHasSuccessfulRun(studentId, blockId)) {
            throw new IllegalArgumentException("Run this code activity successfully before completing it.");
        }

        saveBlockProgress(student, block);
        refreshLessonProgress(lesson, student);
        return getProgress(courseId, moduleId, lessonId, studentId);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getProgress(Long courseId, Long moduleId, Long lessonId, Long studentId) {
        Lesson lesson = accessService.findPublishedLesson(courseId, moduleId, lessonId);
        accessService.ensureAccess(lesson, studentId);
        Student student = findActiveStudent(studentId);
        List<Map<String, Object>> activities = new ArrayList<>();
        int completedCount = 0;

        for (LessonContentBlock block : blockRepository.findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessonId)) {
            boolean completed = activityProgressRepository
                    .findByStudentIdAndBlockId(student.getId(), block.getId()).isPresent();
            if (completed) completedCount++;
            Map<String, Object> activity = new LinkedHashMap<>();
            activity.put("activityType", "BLOCK");
            activity.put("activityId", block.getId());
            activity.put("completed", completed);
            activities.add(activity);
        }
        for (Quiz quiz : quizRepository.findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessonId)) {
            boolean completed = quizAttemptRepository.existsByStudentIdAndQuizIdAndPassedTrue(
                    student.getId(), quiz.getId());
            if (completed) completedCount++;
            Map<String, Object> activity = new LinkedHashMap<>();
            activity.put("activityType", "QUIZ");
            activity.put("activityId", quiz.getId());
            activity.put("completed", completed);
            activities.add(activity);
        }

        activities.sort((first, second) -> Integer.compare(
                sequenceOrder(lessonId, first), sequenceOrder(lessonId, second)));
        int total = activities.size();
        boolean completed = total > 0 && completedCount == total;
        boolean persistedCompletion = lessonProgressRepository
                .existsByStudentIdAndLessonId(studentId, lessonId);
        return Map.of(
                "lessonId", lessonId,
                "completed", completed || persistedCompletion,
                "completedActivities", completedCount,
                "totalActivities", total,
                "activities", activities
        );
    }

    public void refreshLessonProgress(Lesson lesson, Student student) {
        Long lessonId = lesson.getId();
        List<LessonContentBlock> blocks = blockRepository
                .findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessonId);
        List<Quiz> quizzes = quizRepository.findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessonId);
        int total = blocks.size() + quizzes.size();
        if (total == 0) return;

        boolean blocksComplete = blocks.stream().allMatch(block -> activityProgressRepository
                .findByStudentIdAndBlockId(student.getId(), block.getId()).isPresent());
        boolean quizzesComplete = quizzes.stream().allMatch(quiz -> quizAttemptRepository
                .existsByStudentIdAndQuizIdAndPassedTrue(student.getId(), quiz.getId()));
        if (!blocksComplete || !quizzesComplete) return;

        if (lessonProgressRepository.findByStudentIdAndLessonId(student.getId(), lessonId).isEmpty()) {
            StudentLessonProgress lessonProgress = new StudentLessonProgress();
            lessonProgress.setStudent(student);
            lessonProgress.setLesson(lesson);
            lessonProgressRepository.save(lessonProgress);
        }

        CourseModule module = lesson.getModule();
        List<Lesson> publishedLessons = lessonRepository
                .findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(module.getId());
        if (!publishedLessons.isEmpty() && publishedLessons.stream().allMatch(item ->
                lessonProgressRepository.existsByStudentIdAndLessonId(student.getId(), item.getId()))) {
            StudentProgress moduleProgress = moduleProgressRepository
                    .findByStudentIdAndModuleId(student.getId(), module.getId())
                    .orElseGet(() -> {
                        StudentProgress created = new StudentProgress();
                        created.setStudent(student);
                        created.setModule(module);
                        created.setStartedAt(LocalDateTime.now());
                        return created;
                    });
            moduleProgress.setStatus(ProgressStatus.COMPLETED);
            if (moduleProgress.getStartedAt() == null) {
                moduleProgress.setStartedAt(LocalDateTime.now());
            }
            if (moduleProgress.getCompletedAt() == null) {
                moduleProgress.setCompletedAt(LocalDateTime.now());
            }
            moduleProgressRepository.save(moduleProgress);
        }
    }

    public void completeSuccessfulCodeActivity(Student student, LessonContentBlock block) {
        if (block.getLesson() == null) return;
        saveBlockProgress(student, block);
        refreshLessonProgress(block.getLesson(), student);
    }

    private void saveBlockProgress(Student student, LessonContentBlock block) {
        if (activityProgressRepository.findByStudentIdAndBlockId(student.getId(), block.getId()).isPresent()) {
            return;
        }
        StudentActivityProgress progress = new StudentActivityProgress();
        progress.setStudent(student);
        progress.setBlock(block);
        activityProgressRepository.save(progress);
    }

    private boolean codeActivityHasSuccessfulRun(Long studentId, Long blockId) {
        return codeSubmissionRepository.existsByStudentIdAndActivityBlock_IdAndStatusAndPassedTrue(
                studentId, blockId, CodeSubmissionStatus.COMPLETED);
    }

    private int sequenceOrder(Long lessonId, Map<String, Object> progress) {
        Long activityId = (Long) progress.get("activityId");
        if ("QUIZ".equals(progress.get("activityType"))) {
            return quizRepository.findById(activityId).map(Quiz::getSequenceOrder).orElse(Integer.MAX_VALUE);
        }
        return blockRepository.findById(activityId).map(LessonContentBlock::getSequenceOrder)
                .orElse(Integer.MAX_VALUE);
    }

    private Student findActiveStudent(Long studentId) {
        return studentRepository.findById(studentId)
                .filter(Student::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active student not found"));
    }
}
