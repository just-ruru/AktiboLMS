package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.ContentBlockRequest;
import com.aktibolms.backend.dto.response.ContentBlockResponse;
import com.aktibolms.backend.entity.CourseModule;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.entity.LessonContentBlock;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.CourseModuleRepository;
import com.aktibolms.backend.repository.LessonContentBlockRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class LessonContentBlockService {
    private final CourseModuleRepository moduleRepository;
    private final LessonContentBlockRepository blockRepository;

    public LessonContentBlockService(CourseModuleRepository moduleRepository,
                                     LessonContentBlockRepository blockRepository) {
        this.moduleRepository = moduleRepository;
        this.blockRepository = blockRepository;
    }

    public ContentBlockResponse create(Long courseId, Long moduleId, ContentBlockRequest request) {
        CourseModule module = findModule(courseId, moduleId);
        ensureSequence(moduleId, request.getSequenceOrder());
        LessonContentBlock block = new LessonContentBlock();
        block.setModule(module);
        apply(block, request);
        return new ContentBlockResponse(blockRepository.save(block));
    }

    @Transactional(readOnly = true)
    public List<ContentBlockResponse> listPublished(Long courseId, Long moduleId) {
        CourseModule module = findModule(courseId, moduleId);
        ensurePublished(module);
        return blockRepository.findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(moduleId)
                .stream().map(ContentBlockResponse::new).toList();
    }

    @Transactional(readOnly = true)
    public List<ContentBlockResponse> listForManagement(Long courseId, Long moduleId) {
        findModule(courseId, moduleId);
        return blockRepository.findByModuleIdOrderBySequenceOrderAsc(moduleId)
                .stream().map(ContentBlockResponse::new).toList();
    }

    @Transactional(readOnly = true)
    public ContentBlockResponse get(Long courseId, Long moduleId, Long blockId) {
        CourseModule module = findModule(courseId, moduleId);
        ensurePublished(module);
        LessonContentBlock block = blockRepository.findByIdAndModuleId(blockId, moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Content block not found"));
        if (!block.isPublished()) {
            throw new ResourceNotFoundException("Published content block not found");
        }
        return new ContentBlockResponse(block);
    }

    public ContentBlockResponse update(Long courseId, Long moduleId, Long blockId, ContentBlockRequest request) {
        findModule(courseId, moduleId);
        LessonContentBlock block = blockRepository.findByIdAndModuleId(blockId, moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Content block not found"));
        if (!block.getSequenceOrder().equals(request.getSequenceOrder())
                && blockRepository.existsByModuleIdAndSequenceOrder(moduleId, request.getSequenceOrder())) {
            throw new IllegalArgumentException("Content block sequence already exists");
        }
        apply(block, request);
        return new ContentBlockResponse(blockRepository.save(block));
    }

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

    private void ensureSequence(Long moduleId, Integer sequenceOrder) {
        if (blockRepository.existsByModuleIdAndSequenceOrder(moduleId, sequenceOrder)) {
            throw new IllegalArgumentException("Content block sequence already exists");
        }
    }

    private void apply(LessonContentBlock block, ContentBlockRequest request) {
        block.setBlockType(request.getBlockType());
        block.setTitle(request.getTitle());
        block.setContent(request.getContent());
        block.setSequenceOrder(request.getSequenceOrder());
        block.setPublished(request.isPublished());
    }
}
