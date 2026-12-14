package com.aktibolms.backend.service;

import com.aktibolms.backend.entity.*;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Application service for lesson progress use cases, coordinating persistence and domain rules.
 */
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

    /**
     * Records activity-block completion and updates lesson progress when its completion rules are met.
     */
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

    /**
     * Returns the student's progress for the specified lesson.
     */
    @Transactional
    public Map<String, Object> getProgress(Long courseId, Long moduleId, Long lessonId, Long studentId) {
        Lesson lesson = accessService.findPublishedLesson(courseId, moduleId, lessonId);
        accessService.ensureAccess(lesson, studentId);
        Student student = findActiveStudent(studentId);
        List<Map<String, Object>> activities = new ArrayList<>();
        int completedCount = 0;

        List<LessonContentBlock> blocks = blockRepository.findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessonId)
                .stream()
                .filter(block -> block.getBlockType() != ContentBlockType.TEXT)
                .toList();
        List<Quiz> quizzes = quizRepository.findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessonId);

        Set<Long> completedBlockIds = completedBlockIds(student.getId(), blocks);
        Set<Long> passedQuizIds = passedQuizIds(student.getId(), quizzes);

        Map<Long, Integer> sequenceByActivity = new HashMap<>();
        blocks.forEach(block -> sequenceByActivity.put(block.getId(), block.getSequenceOrder()));
        quizzes.forEach(quiz -> sequenceByActivity.put(quiz.getId(), quiz.getSequenceOrder()));

        for (LessonContentBlock block : blocks) {
            boolean completed = completedBlockIds.contains(block.getId());
            if (completed) completedCount++;
            Map<String, Object> activity = new LinkedHashMap<>();
            activity.put("activityType", "BLOCK");
            activity.put("activityId", block.getId());
            activity.put("completed", completed);
            activities.add(activity);
        }
        for (Quiz quiz : quizzes) {
            boolean completed = passedQuizIds.contains(quiz.getId());
            if (completed) completedCount++;
            Map<String, Object> activity = new LinkedHashMap<>();
            activity.put("activityType", "QUIZ");
            activity.put("activityId", quiz.getId());
            activity.put("completed", completed);
            activities.add(activity);
        }

        activities.sort((first, second) -> Integer.compare(
                sequenceByActivity.getOrDefault((Long) first.get("activityId"), Integer.MAX_VALUE),
                sequenceByActivity.getOrDefault((Long) second.get("activityId"), Integer.MAX_VALUE)));
        int total = activities.size();
        boolean completed = completedCount == total;
        boolean persistedCompletion = lessonProgressRepository
                .existsByStudentIdAndLessonId(studentId, lessonId);
        if (completed && !persistedCompletion) {
            StudentLessonProgress lessonProgress = new StudentLessonProgress();
            lessonProgress.setStudent(student);
            lessonProgress.setLesson(lesson);
            lessonProgressRepository.save(lessonProgress);
            persistedCompletion = true;
        }
        return Map.of(
                "lessonId", lessonId,
                "completed", completed || persistedCompletion,
                "completedActivities", completedCount,
                "totalActivities", total,
                "activities", activities
        );
    }

    /**
     * Recalculates lesson completion from the student's activity state.
     */
    public void refreshLessonProgress(Lesson lesson, Student student) {
        Long lessonId = lesson.getId();
        List<LessonContentBlock> blocks = blockRepository
                .findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessonId)
                .stream()
                .filter(block -> block.getBlockType() != ContentBlockType.TEXT)
                .toList();
        List<Quiz> quizzes = quizRepository.findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessonId);
        int total = blocks.size() + quizzes.size();

        Set<Long> completedBlockIds = completedBlockIds(student.getId(), blocks);
        Set<Long> passedQuizIds = passedQuizIds(student.getId(), quizzes);

        boolean blocksComplete = blocks.isEmpty() || completedBlockIds.size() == blocks.size();
        boolean quizzesComplete = quizzes.isEmpty() || passedQuizIds.size() == quizzes.size();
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
        if (!publishedLessons.isEmpty()) {
            Set<Long> lessonIds = publishedLessons.stream().map(Lesson::getId).collect(Collectors.toSet());
            Set<Long> completedLessonIds = new HashSet<>();
            for (StudentLessonProgress p : lessonProgressRepository.findByStudentIdAndLessonIdIn(student.getId(), new ArrayList<>(lessonIds))) {
                completedLessonIds.add(p.getLesson().getId());
            }
            if (publishedLessons.stream().allMatch(l -> completedLessonIds.contains(l.getId()))) {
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
    }

    private Set<Long> completedBlockIds(Long studentId, List<LessonContentBlock> blocks) {
        Set<Long> blockIds = blocks.stream().map(LessonContentBlock::getId).collect(Collectors.toSet());
        if (blockIds.isEmpty()) return Set.of();
        Set<Long> completed = new HashSet<>();
        for (StudentActivityProgress p : activityProgressRepository.findByStudentIdAndBlockIdIn(studentId, new ArrayList<>(blockIds))) {
            completed.add(p.getBlock().getId());
        }
        return completed;
    }

    private Set<Long> passedQuizIds(Long studentId, List<Quiz> quizzes) {
        Set<Long> quizIds = quizzes.stream().map(Quiz::getId).collect(Collectors.toSet());
        if (quizIds.isEmpty()) return Set.of();
        Set<Long> passed = new HashSet<>();
        for (QuizAttempt qa : quizAttemptRepository.findByStudentIdAndQuizIdInAndPassedTrue(studentId, new ArrayList<>(quizIds))) {
            passed.add(qa.getQuiz().getId());
        }
        return passed;
    }

    /**
     * Marks a code activity complete after successful evaluation.
     */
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

    private Student findActiveStudent(Long studentId) {
        return studentRepository.findById(studentId)
                .filter(Student::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active student not found"));
    }
}
