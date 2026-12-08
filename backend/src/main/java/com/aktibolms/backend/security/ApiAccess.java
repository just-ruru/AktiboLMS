package com.aktibolms.backend.security;

import com.aktibolms.backend.service.EnrollmentService;
import io.jsonwebtoken.Claims;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component("apiAccess")
public class ApiAccess {

    private final EnrollmentService enrollmentService;

    public ApiAccess(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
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

    private boolean hasRole(String role) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null
                && authentication.isAuthenticated()
                && authentication.getAuthorities().stream()
                        .anyMatch(authority -> role.equals(authority.getAuthority()));
    }
}
