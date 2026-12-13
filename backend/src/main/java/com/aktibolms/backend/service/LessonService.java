package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.LessonRequest;
import com.aktibolms.backend.dto.response.LessonResponse;
import com.aktibolms.backend.entity.CourseModule;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.entity.Lesson;
import com.aktibolms.backend.entity.LessonAccessOverride;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.CourseModuleRepository;
import com.aktibolms.backend.repository.LessonRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Application service for lesson use cases, coordinating persistence and domain rules.
 */
@Service
@Transactional
public class LessonService {
    private final CourseModuleRepository moduleRepository;
    private final LessonRepository lessonRepository;
    private final LessonAccessService accessService;

    public LessonService(
            CourseModuleRepository moduleRepository,
            LessonRepository lessonRepository,
            LessonAccessService accessService) {
        this.moduleRepository = moduleRepository;
        this.lessonRepository = lessonRepository;
        this.accessService = accessService;
    }

    /**
     * Creates a lesson in the specified course module.
     */
    public LessonResponse create(Long courseId, Long moduleId, LessonRequest request) {
        CourseModule module = findModule(courseId, moduleId);
        ensureSequenceAvailable(moduleId, request.getSequenceOrder(), null);
        Lesson lesson = new Lesson();
        lesson.setModule(module);
        apply(lesson, request);
        return new LessonResponse(lessonRepository.save(lesson));
    }

    /**
     * Lists published lessons for the specified module.
     */
    @Transactional(readOnly = true)
    public List<LessonResponse> listPublished(Long courseId, Long moduleId) {
        CourseModule module = findModule(courseId, moduleId);
        ensureModulePublished(module);
        return lessonRepository.findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(moduleId)
                .stream().map(LessonResponse::new).toList();
    }

    /**
     * Lists published lessons for the specified module.
     */
    @Transactional(readOnly = true)
    public List<LessonResponse> listPublished(Long courseId, Long moduleId, Long studentId) {
        CourseModule module = findModule(courseId, moduleId);
        ensureModulePublished(module);
        return lessonRepository.findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(moduleId)
                .stream()
                .filter(lesson -> accessService.canAccess(lesson, studentId))
                .map(LessonResponse::new)
                .toList();
    }

    /**
     * Lists lessons in the module for instructor management.
     */
    @Transactional(readOnly = true)
    public List<LessonResponse> listForManagement(Long courseId, Long moduleId) {
        findModule(courseId, moduleId);
        return lessonRepository.findByModuleIdOrderBySequenceOrderAsc(moduleId)
                .stream().map(LessonResponse::new).toList();
    }

    /**
     * Returns the specified published lesson when student access rules are met.
     */
    @Transactional(readOnly = true)
    public LessonResponse getPublished(Long courseId, Long moduleId, Long lessonId) {
        CourseModule module = findModule(courseId, moduleId);
        ensureModulePublished(module);
        Lesson lesson = findLesson(moduleId, lessonId);
        if (!lesson.isPublished()) {
            throw new ResourceNotFoundException("Published lesson not found with id: " + lessonId);
        }
        return new LessonResponse(lesson);
    }

    /**
     * Returns the specified published lesson when student access rules are met.
     */
    @Transactional(readOnly = true)
    public LessonResponse getPublished(Long courseId, Long moduleId, Long lessonId, Long studentId) {
        Lesson lesson = accessService.findPublishedLesson(courseId, moduleId, lessonId);
        accessService.ensureAccess(lesson, studentId);
        return new LessonResponse(lesson);
    }

    /**
     * Updates the specified lesson.
     */
    public LessonResponse update(Long courseId, Long moduleId, Long lessonId, LessonRequest request) {
        findModule(courseId, moduleId);
        Lesson lesson = findLesson(moduleId, lessonId);
        ensureSequenceAvailable(moduleId, request.getSequenceOrder(), lessonId);
        apply(lesson, request);
        return new LessonResponse(lessonRepository.save(lesson));
    }

    /**
     * Removes the lesson through the applicable lifecycle rules.
     */
    public void delete(Long courseId, Long moduleId, Long lessonId) {
        findModule(courseId, moduleId);
        lessonRepository.delete(findLesson(moduleId, lessonId));
    }

    private CourseModule findModule(Long courseId, Long moduleId) {
        return moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Module not found with id: " + moduleId + " in course: " + courseId));
    }

    private Lesson findLesson(Long moduleId, Long lessonId) {
        return lessonRepository.findByIdAndModuleId(lessonId, moduleId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Lesson not found with id: " + lessonId + " in module: " + moduleId));
    }

    private void ensureModulePublished(CourseModule module) {
        if (!module.isPublished() || module.getCourse().getStatus() != CourseStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Published module not found");
        }
    }

    private void ensureSequenceAvailable(Long moduleId, Integer sequenceOrder, Long currentLessonId) {
        boolean exists = currentLessonId == null
                ? lessonRepository.existsByModuleIdAndSequenceOrder(moduleId, sequenceOrder)
                : lessonRepository.existsByModuleIdAndSequenceOrderAndIdNot(moduleId, sequenceOrder, currentLessonId);
        if (exists) {
            throw new IllegalArgumentException("Lesson sequence order already exists in module " + moduleId);
        }
    }

    private void apply(Lesson lesson, LessonRequest request) {
        lesson.setTitle(request.getTitle());
        lesson.setDescription(request.getDescription());
        lesson.setSequenceOrder(request.getSequenceOrder());
        lesson.setPublished(request.isPublished());
    }
}
