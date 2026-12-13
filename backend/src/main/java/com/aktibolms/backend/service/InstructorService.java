package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.InstructorRequest;
import com.aktibolms.backend.dto.response.InstructorResponse;
import com.aktibolms.backend.entity.Instructor;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.InstructorRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business logic for Instructor CRUD operations.
 *
 * All methods are read-only or transactional as appropriate. Passwords are hashed
 * with BCrypt before being stored.
 */
@Service
@Transactional
public class InstructorService {

    private final InstructorRepository instructorRepository;

    private final BCryptPasswordEncoder passwordEncoder;

    public InstructorService(InstructorRepository instructorRepository, BCryptPasswordEncoder passwordEncoder) {
        this.instructorRepository = instructorRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Creates an instructor account, rejects duplicate email or instructor ID, and stores the password as a BCrypt
     * hash.
     */
    public InstructorResponse createInstructor(InstructorRequest request) {
        if (instructorRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already registered: " + request.getEmail());
        }
        if (instructorRepository.existsByInstructorId(request.getInstructorId())) {
            throw new IllegalArgumentException("Instructor ID already exists: " + request.getInstructorId());
        }

        Instructor instructor = new Instructor(
                request.getInstructorId(),
                request.getFirstName(),
                request.getLastName(),
                request.getEmail(),
                passwordEncoder.encode(request.getPassword()),
                request.getDescription()
        );

        Instructor saved = instructorRepository.save(instructor);
        return new InstructorResponse(saved);
    }

    /**
     * Returns the specified active instructor.
     */
    @Transactional(readOnly = true)
    public InstructorResponse getInstructorById(Long id) {
        Instructor instructor = instructorRepository.findById(id)
                .filter(Instructor::isActive)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Instructor not found with id: " + id));
        return new InstructorResponse(instructor);
    }

    /**
     * Lists active instructors using the supplied pagination.
     */
    @Transactional(readOnly = true)
    public Page<InstructorResponse> getAllInstructors(Pageable pageable) {
        return instructorRepository.findByIsActiveTrue(pageable)
                .map(InstructorResponse::new);
    }

    /**
     * Updates the specified active instructor and hashes a replacement password when provided.
     */
    public InstructorResponse updateInstructor(Long id, InstructorRequest request) {
        Instructor instructor = instructorRepository.findById(id)
                .filter(Instructor::isActive)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Instructor not found with id: " + id));

        if (!instructor.getEmail().equals(request.getEmail())) {
            if (instructorRepository.existsByEmail(request.getEmail())) {
                throw new IllegalArgumentException("Email already registered: " + request.getEmail());
            }
        }

        if (!instructor.getInstructorId().equals(request.getInstructorId())) {
            if (instructorRepository.existsByInstructorId(request.getInstructorId())) {
                throw new IllegalArgumentException("Instructor ID already exists: " + request.getInstructorId());
            }
        }

        instructor.setInstructorId(request.getInstructorId());
        instructor.setFirstName(request.getFirstName());
        instructor.setLastName(request.getLastName());
        instructor.setEmail(request.getEmail());
        instructor.setDescription(request.getDescription());

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            instructor.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        Instructor saved = instructorRepository.save(instructor);
        return new InstructorResponse(saved);
    }

    /**
     * Deactivates the instructor account without deleting it.
     */
    public void deactivateInstructor(Long id) {
        Instructor instructor = instructorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Instructor not found with id: " + id));

        instructor.setActive(false);
        instructorRepository.save(instructor);
    }
}