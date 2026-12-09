package com.aktibolms.backend.security;

import com.aktibolms.backend.service.EnrollmentService;
import com.aktibolms.backend.service.CourseModuleService;
import com.aktibolms.backend.service.LessonAccessService;
import io.jsonwebtoken.Claims;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component("apiAccess")
public class ApiAccess {

    private final EnrollmentService enrollmentService;
    private final com.aktibolms.backend.service.CourseAssignmentService assignmentService;
    private final CourseModuleService moduleService;
    private final LessonAccessService lessonAccessService;

    public ApiAccess(
            EnrollmentService enrollmentService,
            com.aktibolms.backend.service.CourseAssignmentService assignmentService,
            CourseModuleService moduleService,
            LessonAccessService lessonAccessService) {
        this.enrollmentService = enrollmentService;
        this.assignmentService = assignmentService;
        this.moduleService = moduleService;
        this.lessonAccessService = lessonAccessService;
    }

    public Long currentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication.getDetails() instanceof Claims claims)) {
            throw new AccessDeniedException("An authenticated user is required");
        }
        Object claimUserId = claims.get("userId");
        if (claimUserId instanceof Number number && number.longValue() > 0) {
            return number.longValue();
        }
        throw new AccessDeniedException("A valid authenticated user is required");
    }

    public boolean ownsUser(Long userId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        Object details = authentication.getDetails();
        if (!(details instanceof Claims claims)) {
            return false;
        }
        Object claimUserId = claims.get("userId");
        if (claimUserId instanceof Number number) {
            return number.longValue() == userId;
        }
        return false;
    }

    public boolean isInstructor() {
        return hasRole("ROLE_INSTRUCTOR");
    }

    public boolean isStudent() {
        return hasRole("ROLE_STUDENT");
    }

    public boolean handlesCourse(Long courseId) {
        Long instructorId = authenticatedUserIdOrNull();
        return hasRole("ROLE_INSTRUCTOR")
                && instructorId != null
                && assignmentService.isInstructorAssigned(instructorId, courseId);
    }

    public boolean ownsAssignment(Long assignmentId) {
        Long instructorId = authenticatedUserIdOrNull();
        return hasRole("ROLE_INSTRUCTOR")
                && instructorId != null
                && assignmentService.isAssignmentOwnedBy(assignmentId, instructorId);
    }

    public boolean ownsModule(Long courseId, Long moduleId) {
        Long instructorId = authenticatedUserIdOrNull();
        return hasRole("ROLE_INSTRUCTOR")
                && instructorId != null
                && moduleService.isOwnedBy(courseId, moduleId, instructorId);
    }

    public boolean canAccessModule(Long courseId, Long moduleId) {
        Long studentId = authenticatedUserIdOrNull();
        return hasRole("ROLE_STUDENT")
                && studentId != null
                && lessonAccessService.canAccessModule(courseId, moduleId, studentId);
    }

    public boolean isEnrolledInCourse(Long courseId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        Object details = authentication.getDetails();
        if (!(details instanceof Claims claims)) {
            return false;
        }
        Object claimUserId = claims.get("userId");
        if (claimUserId instanceof Number number) {
            Long studentId = number.longValue();
            return enrollmentService.isStudentEnrolledInCourse(studentId, courseId);
        }
        return false;
    }

    public boolean isEnrolledInAssignment(Long assignmentId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        Object details = authentication.getDetails();
        if (!(details instanceof Claims claims)) {
            return false;
        }
        Object claimUserId = claims.get("userId");
        return claimUserId instanceof Number number
                && enrollmentService.isStudentEnrolledInAssignment(number.longValue(), assignmentId);
    }

    private boolean hasRole(String role) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null
                && authentication.isAuthenticated()
                && authentication.getAuthorities().stream()
                        .anyMatch(authority -> role.equals(authority.getAuthority()));
    }

    private Long authenticatedUserIdOrNull() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication.getDetails() instanceof Claims claims)) {
            return null;
        }
        Object claimUserId = claims.get("userId");
        return claimUserId instanceof Number number ? number.longValue() : null;
    }
}
