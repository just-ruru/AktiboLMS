package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.ForgotPasswordRequest;
import com.aktibolms.backend.dto.request.ChangePasswordRequest;
import com.aktibolms.backend.dto.request.LoginRequest;
import com.aktibolms.backend.dto.request.ResetPasswordRequest;
import com.aktibolms.backend.dto.response.AuthResponse;
import com.aktibolms.backend.dto.response.InstructorResponse;
import com.aktibolms.backend.dto.response.StudentResponse;
import com.aktibolms.backend.entity.Instructor;
import com.aktibolms.backend.entity.PasswordResetToken;
import com.aktibolms.backend.entity.Student;
import com.aktibolms.backend.repository.InstructorRepository;
import com.aktibolms.backend.repository.PasswordResetTokenRepository;
import com.aktibolms.backend.repository.StudentRepository;
import com.aktibolms.backend.security.JwtService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;

/**
 * Application service for auth use cases, coordinating persistence and domain rules.
 */
@Service
@Transactional
public class AuthService {
    private final StudentRepository studentRepository;
    private final InstructorRepository instructorRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SecureRandom random = new SecureRandom();

    public AuthService(StudentRepository studentRepository,
                       InstructorRepository instructorRepository,
                       PasswordResetTokenRepository resetTokenRepository,
                       BCryptPasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.studentRepository = studentRepository;
        this.instructorRepository = instructorRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    /**
     * Authenticates an active student or instructor and returns a role-bearing access token.
     */
    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail() == null ? "" : request.getEmail().trim();
        Student student = studentRepository.findByEmailIgnoreCase(email)
                .filter(Student::isActive)
                .filter(account -> passwordMatches(request.getPassword(), account.getPassword()))
                .orElse(null);
        if (student != null) {
            String token = jwtService.generateToken(student.getEmail(), "STUDENT", student.getId());
            return new AuthResponse(token, "STUDENT", new StudentResponse(student));
        }

        Instructor instructor = instructorRepository.findByEmailIgnoreCase(email)
                .filter(Instructor::isActive)
                .filter(account -> passwordMatches(request.getPassword(), account.getPassword()))
                .orElse(null);
        if (instructor != null) {
            String token = jwtService.generateToken(instructor.getEmail(), "INSTRUCTOR", instructor.getId());
            return new AuthResponse(token, "INSTRUCTOR", new InstructorResponse(instructor));
        }

        throw new IllegalArgumentException("Invalid email or password");
    }

    private boolean passwordMatches(String rawPassword, String storedHash) {
        if (rawPassword == null || storedHash == null || storedHash.isBlank()) {
            return false;
        }
        return passwordEncoder.matches(rawPassword, storedHash);
    }

    /**
     * Verifies the current password and stores a BCrypt hash of the replacement password.
     */
    public Map<String, String> changePassword(String email, String role, ChangePasswordRequest request) {
        if ("STUDENT".equals(role)) {
            Student student = studentRepository.findByEmail(email)
                    .filter(Student::isActive)
                    .orElseThrow(() -> new IllegalArgumentException("Account not found"));
            updatePassword(student.getPassword(), request, student::setPassword, () -> studentRepository.save(student));
        } else if ("INSTRUCTOR".equals(role)) {
            Instructor instructor = instructorRepository.findByEmail(email)
                    .filter(Instructor::isActive)
                    .orElseThrow(() -> new IllegalArgumentException("Account not found"));
            updatePassword(instructor.getPassword(), request, instructor::setPassword, () -> instructorRepository.save(instructor));
        } else {
            throw new IllegalArgumentException("A student or instructor session is required");
        }

        return Map.of("message", "Password changed successfully");
    }

    private void updatePassword(String currentHash, ChangePasswordRequest request,
                                java.util.function.Consumer<String> savePassword,
                                Runnable persistAccount) {
        if (!passwordEncoder.matches(request.getCurrentPassword(), currentHash)) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        if (passwordEncoder.matches(request.getNewPassword(), currentHash)) {
            throw new IllegalArgumentException("Choose a password different from your current one");
        }
        savePassword.accept(passwordEncoder.encode(request.getNewPassword()));
        persistAccount.run();
    }

    /**
     * Creates a short-lived reset token for a known active account without revealing whether the email is
     * registered.
     */
    public Map<String, String> forgotPassword(ForgotPasswordRequest request) {
        Student student = studentRepository.findByEmail(request.getEmail())
                .filter(Student::isActive).orElse(null);
        Instructor instructor = student == null
                ? instructorRepository.findByEmail(request.getEmail()).filter(Instructor::isActive).orElse(null)
                : null;

        if (student != null || instructor != null) {
            byte[] bytes = new byte[32];
            random.nextBytes(bytes);
            String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
            PasswordResetToken token = new PasswordResetToken();
            token.setEmail(request.getEmail());
            token.setRole(student != null ? "STUDENT" : "INSTRUCTOR");
            token.setTokenHash(hash(rawToken));
            token.setExpiresAt(LocalDateTime.now().plusMinutes(30));
            resetTokenRepository.save(token);
        }
        return Map.of("message", "If the email is registered, a password reset link has been sent");
    }

    /**
     * Validates and consumes a non-expired reset token, then stores the new password hash.
     */
    public Map<String, String> resetPassword(ResetPasswordRequest request) {
        String hash = hash(request.getToken());
        PasswordResetToken token = resetTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset token"));
        if (token.isUsed() || token.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Invalid or expired reset token");
        }

        if ("STUDENT".equals(token.getRole())) {
            Student student = studentRepository.findByEmail(token.getEmail())
                    .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset token"));
            student.setPassword(passwordEncoder.encode(request.getNewPassword()));
            studentRepository.save(student);
        } else {
            Instructor instructor = instructorRepository.findByEmail(token.getEmail())
                    .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset token"));
            instructor.setPassword(passwordEncoder.encode(request.getNewPassword()));
            instructorRepository.save(instructor);
        }

        token.setUsed(true);
        resetTokenRepository.save(token);
        return Map.of("message", "Password reset successfully");
    }

    private String hash(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash reset token", ex);
        }
    }
}
