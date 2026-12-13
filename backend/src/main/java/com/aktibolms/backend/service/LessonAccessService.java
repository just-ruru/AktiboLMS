package com.aktibolms.backend.service;

import com.aktibolms.backend.entity.Course;
import com.aktibolms.backend.entity.CourseModule;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.entity.EnrollmentStatus;
import com.aktibolms.backend.entity.Lesson;
import com.aktibolms.backend.entity.Student;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.CourseEnrollmentRepository;
import com.aktibolms.backend.repository.CourseModuleRepository;
import com.aktibolms.backend.repository.LessonRepository;
import com.aktibolms.backend.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Application service for lesson access use cases, coordinating persistence and domain rules.
 */
@Service
@Transactional(readOnly = true)
public class LessonAccessService {
    private final CourseModuleRepository moduleRepository;
    private final LessonRepository lessonRepository;
    private final StudentRepository studentRepository;
    private final CourseEnrollmentRepository enrollmentRepository;

    public LessonAccessService(
            CourseModuleRepository moduleRepository,
            LessonRepository lessonRepository,
            StudentRepository studentRepository,
            CourseEnrollmentRepository enrollmentRepository) {
        this.moduleRepository = moduleRepository;
        this.lessonRepository = lessonRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    /**
     * Reports whether the student may access the lesson under current enrollment and progression rules.
     */
    public boolean canAccess(Lesson lesson, Long studentId) {
        CourseModule module = lesson.getModule();
        Course course = module.getCourse();
        return lesson.isPublished()
                && module.isPublished()
                && !module.isArchived()
                && course.getStatus() == CourseStatus.PUBLISHED
                && canAccessModule(module, studentId);
    }

    /**
     * Reports whether the student may access the module under current enrollment rules.
     */
    public boolean canAccessModule(Long courseId, Long moduleId, Long studentId) {
        return moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .filter(CourseModule::isPublished)
                .filter(module -> module.getCourse().getStatus() == CourseStatus.PUBLISHED)
                .map(module -> canAccessModule(module, studentId))
                .orElse(false);
    }

    /**
     * Rejects access unless the student is authorized for the specified module.
     */
    public void ensureModuleAccess(Long courseId, Long moduleId, Long studentId) {
        if (!canAccessModule(courseId, moduleId, studentId)) {
            throw new ResourceNotFoundException("Published module not found or unavailable");
        }
    }

    private boolean canAccessModule(CourseModule module, Long studentId) {
        return module.getInstructor() != null
                && studentRepository.findById(studentId)
                        .filter(Student::isActive)
                        .map(student -> enrollmentRepository.existsActiveInstructorEnrollment(
                                student.getId(),
                                module.getCourse().getId(),
                                module.getInstructor().getId(),
                                List.of(EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED)))
                        .orElse(false);
    }

    /**
     * Rejects access unless the student may access the lesson.
     */
    public void ensureAccess(Lesson lesson, Long studentId) {
        if (!canAccess(lesson, studentId)) {
            throw new ResourceNotFoundException("Published lesson not found or is unavailable");
        }
    }

    /**
     * Returns the published lesson in the specified course and module.
     */
    public Lesson findPublishedLesson(Long courseId, Long moduleId, Long lessonId) {
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .filter(CourseModule::isPublished)
                .filter(value -> value.getCourse().getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published module not found"));
        return lessonRepository.findByIdAndModuleId(lessonId, module.getId())
                .filter(Lesson::isPublished)
                .orElseThrow(() -> new ResourceNotFoundException("Published lesson not found"));
    }

}
