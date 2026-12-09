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

    @Test
    void anonymousCannotOwnResource() {
        SecurityContextHolder.clearContext();

        assertFalse(apiAccess.ownsUser(42L));
    }

    @Test
    void studentEnrolledInCourseReturnsTrue() {
        Claims claims = mock(Claims.class);
        when(claims.get("userId")).thenReturn(42L);
        setAuthentication("student@example.com", "ROLE_STUDENT", claims);
        when(enrollmentService.isStudentEnrolledInCourse(42L, 100L)).thenReturn(true);

        assertTrue(apiAccess.isEnrolledInCourse(100L));
    }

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
