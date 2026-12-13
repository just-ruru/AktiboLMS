package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.ContentBlockRequest;
import com.aktibolms.backend.dto.response.ContentBlockResponse;
import com.aktibolms.backend.entity.CourseModule;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.entity.LessonContentBlock;
import com.aktibolms.backend.entity.Lesson;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.CourseModuleRepository;
import com.aktibolms.backend.repository.LessonContentBlockRepository;
import com.aktibolms.backend.repository.LessonRepository;
import com.aktibolms.backend.repository.QuizRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Application service for lesson content block use cases, coordinating persistence and domain rules.
 */
@Service
@Transactional
public class LessonContentBlockService {
    private final CourseModuleRepository moduleRepository;
    private final LessonContentBlockRepository blockRepository;
    private final QuizRepository quizRepository;
    private final LessonRepository lessonRepository;
    private final LessonAccessService lessonAccessService;

    public LessonContentBlockService(CourseModuleRepository moduleRepository,
                                     LessonContentBlockRepository blockRepository,
                                     QuizRepository quizRepository,
                                     LessonRepository lessonRepository,
                                     LessonAccessService lessonAccessService) {
        this.moduleRepository = moduleRepository;
        this.blockRepository = blockRepository;
        this.quizRepository = quizRepository;
        this.lessonRepository = lessonRepository;
        this.lessonAccessService = lessonAccessService;
    }

    /**
     * Creates a content block in the specified module.
     */
    public ContentBlockResponse create(Long courseId, Long moduleId, ContentBlockRequest request) {
        CourseModule module = findModule(courseId, moduleId);
        ensureSequence(moduleId, request.getLessonId(), request.getSequenceOrder(), null);
        LessonContentBlock block = new LessonContentBlock();
        block.setModule(module);
        block.setLesson(findRequestedLesson(moduleId, request.getLessonId()));
        apply(block, request);
        return new ContentBlockResponse(blockRepository.save(block));
    }

    /**
     * Lists published content blocks visible to students.
     */
    @Transactional(readOnly = true)
    public List<ContentBlockResponse> listPublished(Long courseId, Long moduleId) {
        CourseModule module = findModule(courseId, moduleId);
        ensurePublished(module);
        return blockRepository.findByModuleIdAndLessonIsNullAndPublishedTrueOrderBySequenceOrderAsc(moduleId)
                .stream().map(ContentBlockResponse::new).toList();
    }

    /**
     * Lists published content blocks visible to students.
     */
    @Transactional(readOnly = true)
    public List<ContentBlockResponse> listPublished(Long courseId, Long moduleId, Long studentId) {
        lessonAccessService.ensureModuleAccess(courseId, moduleId, studentId);
        return listPublished(courseId, moduleId);
    }

    /**
     * Lists content blocks for instructor management.
     */
    @Transactional(readOnly = true)
    public List<ContentBlockResponse> listForManagement(Long courseId, Long moduleId) {
        findModule(courseId, moduleId);
        return blockRepository.findByModuleIdOrderBySequenceOrderAsc(moduleId)
                .stream().map(ContentBlockResponse::new).toList();
    }

    /**
     * Lists published content blocks for the specified lesson.
     */
    @Transactional(readOnly = true)
    public List<ContentBlockResponse> listPublishedForLesson(
            Long courseId, Long moduleId, Long lessonId, Long studentId) {
        CourseModule module = findModule(courseId, moduleId);
        ensurePublished(module);
        Lesson lesson = findLesson(moduleId, lessonId);
        ensureLessonPublished(lesson);
        lessonAccessService.ensureAccess(lesson, studentId);
        return blockRepository.findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessonId)
                .stream().map(ContentBlockResponse::new).toList();
    }

    /**
     * Lists content blocks for instructor management of the lesson.
     */
    @Transactional(readOnly = true)
    public List<ContentBlockResponse> listForLessonManagement(Long courseId, Long moduleId, Long lessonId) {
        findModule(courseId, moduleId);
        findLesson(moduleId, lessonId);
        return blockRepository.findByLessonIdOrderBySequenceOrderAsc(lessonId)
                .stream().map(ContentBlockResponse::new).toList();
    }

    /**
     * Returns the requested content block.
     */
    @Transactional(readOnly = true)
    public ContentBlockResponse get(Long courseId, Long moduleId, Long blockId) {
        return get(courseId, moduleId, blockId, null);
    }

    /**
     * Returns the requested content block.
     */
    public ContentBlockResponse get(Long courseId, Long moduleId, Long blockId, Long studentId) {
        CourseModule module = findModule(courseId, moduleId);
        ensurePublished(module);
        LessonContentBlock block = blockRepository.findByIdAndModuleId(blockId, moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Content block not found"));
        if (!block.isPublished()) {
            throw new ResourceNotFoundException("Published content block not found");
        }
        if (block.getLesson() != null) {
            if (studentId == null) {
                throw new ResourceNotFoundException("Published content block not found");
            }
            lessonAccessService.ensureAccess(block.getLesson(), studentId);
        } else if (studentId != null) {
            lessonAccessService.ensureModuleAccess(courseId, moduleId, studentId);
        } else {
            throw new ResourceNotFoundException("Published content block not found");
        }
        return new ContentBlockResponse(block);
    }

    /**
     * Updates the requested content block.
     */
    public ContentBlockResponse update(Long courseId, Long moduleId, Long blockId, ContentBlockRequest request) {
        findModule(courseId, moduleId);
        LessonContentBlock block = blockRepository.findByIdAndModuleId(blockId, moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Content block not found"));
        Long lessonId = request.getLessonId() != null
                ? request.getLessonId()
                : block.getLesson() == null ? null : block.getLesson().getId();
        ensureSequence(moduleId, lessonId, request.getSequenceOrder(), blockId);
        if (request.getLessonId() != null) {
            block.setLesson(findRequestedLesson(moduleId, request.getLessonId()));
        }
        apply(block, request);
        return new ContentBlockResponse(blockRepository.save(block));
    }

    /**
     * Deletes the requested content block.
     */
    public void delete(Long courseId, Long moduleId, Long blockId) {
        findModule(courseId, moduleId);
        LessonContentBlock block = blockRepository.findByIdAndModuleId(blockId, moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Content block not found"));
        blockRepository.delete(block);
    }

    private CourseModule findModule(Long courseId, Long moduleId) {
        return moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Module not found with id: " + moduleId + " in course: " + courseId));
    }

    private void ensurePublished(CourseModule module) {
        if (!module.isPublished() || module.getCourse().getStatus() != CourseStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Published module not found");
        }
    }

    private Lesson findRequestedLesson(Long moduleId, Long lessonId) {
        if (lessonId == null) return null;
        return findLesson(moduleId, lessonId);
    }

    private Lesson findLesson(Long moduleId, Long lessonId) {
        return lessonRepository.findByIdAndModuleId(lessonId, moduleId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Lesson not found with id: " + lessonId + " in module: " + moduleId));
    }

    private void ensureLessonPublished(Lesson lesson) {
        if (!lesson.isPublished()) {
            throw new ResourceNotFoundException("Published lesson not found");
        }
    }

    private void ensureSequence(Long moduleId, Long lessonId, Integer sequenceOrder, Long currentBlockId) {
        boolean blockSequenceExists = currentBlockId == null
                ? blockRepository.existsByModuleIdAndLessonIdAndSequenceOrder(moduleId, lessonId, sequenceOrder)
                : blockRepository.existsByModuleIdAndLessonIdAndSequenceOrderAndIdNot(
                        moduleId, lessonId, sequenceOrder, currentBlockId);
        boolean quizSequenceExists = quizRepository
                .existsByModuleIdAndLessonIdAndSequenceOrder(moduleId, lessonId, sequenceOrder);
        if (blockSequenceExists || quizSequenceExists) {
            throw new IllegalArgumentException("Activity sequence order already exists in this lesson");
        }
    }

    private void apply(LessonContentBlock block, ContentBlockRequest request) {
        block.setBlockType(request.getBlockType());
        block.setTitle(request.getTitle());
        if (request.getLanguage() != null) {
            block.setLanguage(request.getLanguage().toLowerCase());
        } else if (block.getLanguage() == null) {
            block.setLanguage("javascript");
        }
        block.setContent(request.getContent());
        block.setSequenceOrder(request.getSequenceOrder());
        block.setPublished(request.isPublished());
        block.setExpectedOutput(request.getExpectedOutput());
    }
}
