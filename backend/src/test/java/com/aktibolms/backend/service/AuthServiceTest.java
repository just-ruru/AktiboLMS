package com.aktibolms.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.aktibolms.backend.dto.request.ChangePasswordRequest;
import com.aktibolms.backend.dto.request.LoginRequest;
import com.aktibolms.backend.dto.response.AuthResponse;
import com.aktibolms.backend.entity.Student;
import com.aktibolms.backend.repository.StudentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

/**
 * Tests for auth service, covering its externally observable behavior.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@ActiveProfiles("test")
@Transactional
class AuthServiceTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    private Student student;

    @BeforeEach
    void setUp() {
        student = studentRepository.save(new Student(
                "AUTH-001", "Test", "Student", "auth@example.com",
                passwordEncoder.encode("current-pass-1"), null
        ));
    }

    /**
     * Verifies login includes role and user.
     */
    @Test
    void loginIncludesRoleAndUser() {
        LoginRequest request = new LoginRequest();
        request.setEmail(student.getEmail());
        request.setPassword("current-pass-1");

        AuthResponse response = authService.login(request);

        assertThat(response.getRole()).isEqualTo("STUDENT");
        assertThat(response.getAccessToken()).isNotBlank();
    }

    /**
     * Verifies change password requires current password and stores new hash.
     */
    @Test
    void changePasswordRequiresCurrentPasswordAndStoresNewHash() {
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword("current-pass-1");
        request.setNewPassword("replacement-pass-2");

        authService.changePassword(student.getEmail(), "STUDENT", request);

        Student updated = studentRepository.findById(student.getId()).orElseThrow();
        assertThat(passwordEncoder.matches("replacement-pass-2", updated.getPassword())).isTrue();
        assertThat(passwordEncoder.matches("current-pass-1", updated.getPassword())).isFalse();
    }

    /**
     * Verifies change password rejects incorrect current password.
     */
    @Test
    void changePasswordRejectsIncorrectCurrentPassword() {
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword("incorrect-pass");
        request.setNewPassword("replacement-pass-2");

        assertThatThrownBy(() -> authService.changePassword(student.getEmail(), "STUDENT", request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Current password is incorrect");
    }
}
