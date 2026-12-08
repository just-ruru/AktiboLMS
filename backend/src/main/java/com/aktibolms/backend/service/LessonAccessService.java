package com.aktibolms.backend.service;

import com.aktibolms.backend.entity.*;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class LessonAccessService {
    private final CourseModuleRepository moduleRepository;
    private final LessonRepository lessonRepository;
    private final StudentRepository studentRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final StudentProgressRepository moduleProgressRepository;
    private final StudentLessonProgressRepository lessonProgressRepository;

    public LessonAccessService(
            CourseModuleRepository moduleRepository,
            LessonRepository lessonRepository,
            StudentRepository studentRepository,
            CourseEnrollmentRepository enrollmentRepository,
            StudentProgressRepository moduleProgressRepository,
            StudentLessonProgressRepository lessonProgressRepository) {
        this.moduleRepository = moduleRepository;
        this.lessonRepository = lessonRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.moduleProgressRepository = moduleProgressRepository;
        this.lessonProgressRepository = lessonProgressRepository;
    }

    public boolean canAccess(Lesson lesson, Long studentId) {
        CourseModule module = lesson.getModule();
        Course course = module.getCourse();
        if (!lesson.isPublished() || !module.isPublished() || module.isArchived()
                || course.getStatus() != CourseStatus.PUBLISHED
                || !isEnrolled(studentId, course.getId())) {
            return false;
        }

        if (lesson.getAccessOverride() == LessonAccessOverride.LOCKED) return false;
        if (lesson.getAccessOverride() == LessonAccessOverride.UNLOCKED) return true;

        if (course.isModulesSequential()) {
            List<CourseModule> allModules = moduleRepository
                    .findByCourseIdAndIsArchivedFalseOrderBySequenceOrderAsc(course.getId());
            List<CourseModule> previousModules = allModules.stream()
                    .filter(CourseModule::isPublished)
                    .filter(previous -> previous.getSequenceOrder() < module.getSequenceOrder())
                    .toList();

            boolean previousModuleIncomplete = false;
            if (!previousModules.isEmpty()) {
                Set<Long> previousModuleIds = previousModules.stream()
                        .map(CourseModule::getId).collect(Collectors.toSet());
                List<StudentProgress> progresses = moduleProgressRepository
                        .findByStudentIdAndModuleIdIn(studentId, new ArrayList<>(previousModuleIds));
                Set<Long> completedModuleIds = new HashSet<>();
                for (StudentProgress p : progresses) {
                    if (p.getStatus() == ProgressStatus.COMPLETED) {
                        completedModuleIds.add(p.getModule().getId());
                    }
                }
                previousModuleIncomplete = previousModules.stream()
                        .anyMatch(previous -> !completedModuleIds.contains(previous.getId()));
            }
            if (previousModuleIncomplete) return false;
        }

        if (module.isLessonsSequential()) {
            List<Lesson> allLessons = lessonRepository
                    .findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(module.getId());
            List<Lesson> previousLessons = allLessons.stream()
                    .filter(previous -> previous.getSequenceOrder() < lesson.getSequenceOrder())
                    .toList();

            if (!previousLessons.isEmpty()) {
                Set<Long> previousLessonIds = previousLessons.stream()
                        .map(Lesson::getId).collect(Collectors.toSet());
                List<StudentLessonProgress> progresses = lessonProgressRepository
                        .findByStudentIdAndLessonIdIn(studentId, new ArrayList<>(previousLessonIds));
                Set<Long> completedLessonIds = new HashSet<>();
                for (StudentLessonProgress p : progresses) {
                    completedLessonIds.add(p.getLesson().getId());
                }
                return previousLessons.stream().allMatch(l -> completedLessonIds.contains(l.getId()));
            }
            return true;
        }
        return true;
    }

    public void ensureAccess(Lesson lesson, Long studentId) {
        if (!canAccess(lesson, studentId)) {
            throw new ResourceNotFoundException("Published lesson not found or is locked");
        }
    }

    public Lesson findPublishedLesson(Long courseId, Long moduleId, Long lessonId) {
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .filter(CourseModule::isPublished)
                .filter(value -> value.getCourse().getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published module not found"));
        return lessonRepository.findByIdAndModuleId(lessonId, module.getId())
                .filter(Lesson::isPublished)
                .orElseThrow(() -> new ResourceNotFoundException("Published lesson not found"));
    }

    private boolean isEnrolled(Long studentId, Long courseId) {
        return studentRepository.findById(studentId)
                .filter(Student::isActive)
                .flatMap(student -> enrollmentRepository.findByStudentIdAndCourseId(student.getId(), courseId))
                .map(enrollment -> enrollment.getStatus() == EnrollmentStatus.ENROLLED
                        || enrollment.getStatus() == EnrollmentStatus.COMPLETED)
                .orElse(false);
    }
}
