package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.CourseModuleRequest;
import com.aktibolms.backend.dto.response.CourseModuleResponse;
import com.aktibolms.backend.entity.Course;
import com.aktibolms.backend.entity.CourseModule;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.entity.EnrollmentStatus;
import com.aktibolms.backend.entity.Instructor;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.CourseModuleRepository;
import com.aktibolms.backend.repository.CourseRepository;
import com.aktibolms.backend.repository.InstructorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Application service for course module use cases, coordinating persistence and domain rules.
 */
@Service
@Transactional
public class CourseModuleService {

    private final CourseRepository courseRepository;
    private final CourseModuleRepository moduleRepository;
    private final InstructorRepository instructorRepository;

    public CourseModuleService(
            CourseRepository courseRepository,
            CourseModuleRepository moduleRepository,
            InstructorRepository instructorRepository) {
        this.courseRepository = courseRepository;
        this.moduleRepository = moduleRepository;
        this.instructorRepository = instructorRepository;
    }

    /**
     * Creates a module in the specified course.
     */
    public CourseModuleResponse createModule(Long courseId, CourseModuleRequest request) {
        return createModule(courseId, request, null);
    }

    /**
     * Creates a module in the specified course.
     */
    public CourseModuleResponse createModule(
            Long courseId, CourseModuleRequest request, Long instructorId) {
        Course course = findAvailableCourse(courseId);
        ensureSequenceAvailable(courseId, instructorId, request.getSequenceOrder(), null);

        CourseModule module = new CourseModule();
        module.setCourse(course);
        if (instructorId != null) {
            module.setInstructor(findActiveInstructor(instructorId));
        }
        applyRequest(module, request);
        return new CourseModuleResponse(moduleRepository.save(module));
    }

    /**
     * Lists non-archived modules for the course.
     */
    @Transactional(readOnly = true)
    public List<CourseModuleResponse> getModules(Long courseId) {
        findAvailableCourse(courseId);
        return moduleRepository.findByCourseIdAndIsArchivedFalseOrderBySequenceOrderAsc(courseId)
                .stream()
                .map(CourseModuleResponse::new)
                .toList();
    }

    /**
     * Lists published, non-archived modules available to students.
     */
    @Transactional(readOnly = true)
    public List<CourseModuleResponse> getPublishedModules(Long courseId) {
        Course course = courseRepository.findById(courseId)
                .filter(value -> value.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published course not found with id: " + courseId));
        return moduleRepository.findByCourseIdAndIsArchivedFalseAndIsPublishedTrueOrderBySequenceOrderAsc(course.getId())
                .stream()
                .map(CourseModuleResponse::new)
                .toList();
    }

    /**
     * Lists published, non-archived modules available to students.
     */
    @Transactional(readOnly = true)
    public List<CourseModuleResponse> getPublishedModules(Long courseId, Long studentId) {
        Course course = courseRepository.findById(courseId)
                .filter(value -> value.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published course not found with id: " + courseId));
        return moduleRepository.findPublishedModulesForStudent(
                        course.getId(),
                        studentId,
                        List.of(EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED))
                .stream()
                .map(CourseModuleResponse::new)
                .toList();
    }

    /**
     * Lists non-archived modules for instructor management.
     */
    @Transactional(readOnly = true)
    public List<CourseModuleResponse> getManageModules(Long courseId) {
        findAvailableCourse(courseId);
        return moduleRepository.findByCourseIdAndIsArchivedFalseOrderBySequenceOrderAsc(courseId)
                .stream()
                .map(CourseModuleResponse::new)
                .toList();
    }

    /**
     * Lists non-archived modules for instructor management.
     */
    @Transactional(readOnly = true)
    public List<CourseModuleResponse> getManageModules(Long courseId, Long instructorId) {
        findAvailableCourse(courseId);
        return moduleRepository
                .findByCourseIdAndInstructorIdAndIsArchivedFalseOrderBySequenceOrderAsc(courseId, instructorId)
                .stream()
                .map(CourseModuleResponse::new)
                .toList();
    }

    /**
     * Returns the specified non-archived module in the course.
     */
    @Transactional(readOnly = true)
    public CourseModuleResponse getModule(Long courseId, Long moduleId) {
        Course course = courseRepository.findById(courseId)
                .filter(value -> value.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published course not found with id: " + courseId));
        CourseModule module = findAvailableModule(course.getId(), moduleId);
        if (!module.isPublished()) {
            throw new ResourceNotFoundException("Published module not found with id: " + moduleId);
        }
        return new CourseModuleResponse(module);
    }

    /**
     * Updates the specified module in the course.
     */
    public CourseModuleResponse updateModule(Long courseId, Long moduleId, CourseModuleRequest request) {
        findAvailableCourse(courseId);
        CourseModule module = findAvailableModule(courseId, moduleId);
        ensureSequenceAvailable(courseId, request.getSequenceOrder(), moduleId);

        applyRequest(module, request);
        return new CourseModuleResponse(moduleRepository.save(module));
    }

    /**
     * Updates the specified module in the course.
     */
    public CourseModuleResponse updateModule(
            Long courseId, Long moduleId, CourseModuleRequest request, Long instructorId) {
        findAvailableCourse(courseId);
        CourseModule module = findOwnedModule(courseId, moduleId, instructorId);
        ensureSequenceAvailable(courseId, instructorId, request.getSequenceOrder(), moduleId);
        applyRequest(module, request);
        return new CourseModuleResponse(moduleRepository.save(module));
    }

    /**
     * Archives the specified module rather than deleting its learning history.
     */
    public void archiveModule(Long courseId, Long moduleId) {
        findAvailableCourse(courseId);
        CourseModule module = findAvailableModule(courseId, moduleId);
        module.setPublished(false);
        module.setArchived(true);
        moduleRepository.save(module);
    }

    /**
     * Archives the specified module rather than deleting its learning history.
     */
    public void archiveModule(Long courseId, Long moduleId, Long instructorId) {
        CourseModule module = findOwnedModule(courseId, moduleId, instructorId);
        module.setPublished(false);
        module.setArchived(true);
        moduleRepository.save(module);
    }

    /**
     * Reports whether the instructor owns the specified module in the course.
     */
    @Transactional(readOnly = true)
    public boolean isOwnedBy(Long courseId, Long moduleId, Long instructorId) {
        return moduleRepository.existsByIdAndCourseIdAndInstructorIdAndIsArchivedFalse(
                moduleId, courseId, instructorId);
    }

    private Course findAvailableCourse(Long courseId) {
        return courseRepository.findById(courseId)
                .filter(course -> course.getStatus() != CourseStatus.ARCHIVED)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));
    }

    private CourseModule findAvailableModule(Long courseId, Long moduleId) {
        return moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Module not found with id: " + moduleId + " in course: " + courseId));
    }

    private CourseModule findOwnedModule(Long courseId, Long moduleId, Long instructorId) {
        return moduleRepository.findByIdAndCourseIdAndInstructorIdAndIsArchivedFalse(
                        moduleId, courseId, instructorId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Module not found in this instructor's course content"));
    }

    private void ensureSequenceAvailable(Long courseId, Integer sequenceOrder, Long currentModuleId) {
        boolean exists = currentModuleId == null
                ? moduleRepository.existsByCourseIdAndSequenceOrderAndIsArchivedFalse(courseId, sequenceOrder)
                : moduleRepository.existsByCourseIdAndSequenceOrderAndIdNotAndIsArchivedFalse(courseId, sequenceOrder, currentModuleId);
        if (exists) {
            throw new IllegalArgumentException(
                    "Module sequence order already exists in course " + courseId + ": " + sequenceOrder);
        }
    }

    private void ensureSequenceAvailable(
            Long courseId, Long instructorId, Integer sequenceOrder, Long currentModuleId) {
        if (instructorId == null) {
            ensureSequenceAvailable(courseId, sequenceOrder, currentModuleId);
            return;
        }
        List<CourseModule> ownedModules = moduleRepository
                .findByCourseIdAndInstructorIdAndIsArchivedFalseOrderBySequenceOrderAsc(courseId, instructorId);
        boolean exists = ownedModules.stream()
                .anyMatch(module -> module.getSequenceOrder().equals(sequenceOrder)
                        && !module.getId().equals(currentModuleId));
        if (exists) {
            throw new IllegalArgumentException(
                    "Module sequence order already exists in this instructor's course content: " + sequenceOrder);
        }
    }

    private Instructor findActiveInstructor(Long instructorId) {
        return instructorRepository.findById(instructorId)
                .filter(Instructor::isActive)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Active instructor not found with id: " + instructorId));
    }

    private void applyRequest(CourseModule module, CourseModuleRequest request) {
        module.setModuleTitle(request.getModuleTitle());
        module.setSequenceOrder(request.getSequenceOrder());
        module.setPublished(request.isPublished());
    }
}
