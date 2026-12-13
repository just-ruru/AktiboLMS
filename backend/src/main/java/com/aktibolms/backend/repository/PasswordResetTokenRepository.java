package com.aktibolms.backend.repository;

import com.aktibolms.backend.entity.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * Spring Data repository for password reset token; derived queries define the persistence lookup contract.
 */
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {
    /**
     * Finds a password-reset token by its stored hash; never query with a raw token.
     */
    Optional<PasswordResetToken> findByTokenHash(String tokenHash);
}
