package com.aktibolms.backend.security;

import com.aktibolms.backend.service.EnrollmentService;
import com.aktibolms.backend.service.CourseAssignmentService;
import com.aktibolms.backend.service.CourseModuleService;
import com.aktibolms.backend.service.LessonAccessService;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Tests for api access, covering its externally observable behavior.
 */
class ApiAccessTest {

    private final EnrollmentService enrollmentService = mock(EnrollmentService.class);
    private final CourseAssignmentService assignmentService = mock(CourseAssignmentService.class);
    private final CourseModuleService moduleService = mock(CourseModuleService.class);
    private final LessonAccessService lessonAccessService = mock(LessonAccessService.class);
    private final ApiAccess apiAccess =
            new ApiAccess(enrollmentService, assignmentService, moduleService, lessonAccessService);

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    /**
     * Verifies student can own only matching user id.
     */
    @Test
    void studentCanOwnOnlyMatchingUserId() {
        Claims claims = mock(Claims.class);
        when(claims.get("userId")).thenReturn(42L);
        setAuthentication("student@example.com", "ROLE_STUDENT", claims);

        assertTrue(apiAccess.ownsUser(42L));
        assertFalse(apiAccess.ownsUser(43L));
        assertTrue(apiAccess.isStudent());
        assertFalse(apiAccess.isInstructor());
    }

    /**
     * Verifies anonymous cannot own resource.
     */
    @Test
    void anonymousCannotOwnResource() {
        SecurityContextHolder.clearContext();

        assertFalse(apiAccess.ownsUser(42L));
    }

    /**
     * Verifies student enrolled in course returns true.
     */
    @Test
    void studentEnrolledInCourseReturnsTrue() {
        Claims claims = mock(Claims.class);
        when(claims.get("userId")).thenReturn(42L);
        setAuthentication("student@example.com", "ROLE_STUDENT", claims);
        when(enrollmentService.isStudentEnrolledInCourse(42L, 100L)).thenReturn(true);

        assertTrue(apiAccess.isEnrolledInCourse(100L));
    }

    /**
     * Verifies student not enrolled in course returns false.
     */
    @Test
    void studentNotEnrolledInCourseReturnsFalse() {
        Claims claims = mock(Claims.class);
        when(claims.get("userId")).thenReturn(42L);
        setAuthentication("student@example.com", "ROLE_STUDENT", claims);
        when(enrollmentService.isStudentEnrolledInCourse(42L, 100L)).thenReturn(false);

        assertFalse(apiAccess.isEnrolledInCourse(100L));
    }

    private void setAuthentication(String subject, String role, Claims claims) {
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(
                        subject,
                        null,
                        List.of(new SimpleGrantedAuthority(role)));
        authentication.setDetails(claims);
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
