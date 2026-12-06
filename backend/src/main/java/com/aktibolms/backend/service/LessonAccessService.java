package com.aktibolms.backend.service;

import com.aktibolms.backend.entity.*;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
            boolean previousModuleIncomplete = moduleRepository
                    .findByCourseIdAndIsArchivedFalseOrderBySequenceOrderAsc(course.getId())
                    .stream()
                    .filter(CourseModule::isPublished)
                    .filter(previous -> previous.getSequenceOrder() < module.getSequenceOrder())
                    .anyMatch(previous -> moduleProgressRepository
                            .findByStudentIdAndModuleId(studentId, previous.getId())
                            .map(progress -> progress.getStatus() != ProgressStatus.COMPLETED)
                            .orElse(true));
            if (previousModuleIncomplete) return false;
        }

        if (module.isLessonsSequential()) {
            return lessonRepository.findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(module.getId())
                    .stream()
                    .filter(previous -> previous.getSequenceOrder() < lesson.getSequenceOrder())
                    .noneMatch(previous -> !lessonProgressRepository
                            .existsByStudentIdAndLessonId(studentId, previous.getId()));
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
