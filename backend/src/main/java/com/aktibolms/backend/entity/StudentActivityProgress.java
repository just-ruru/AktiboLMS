package com.aktibolms.backend.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

/**
 * JPA entity representing student activity progress state and its persistence relationships.
 */
@Entity
@Table(name = "student_activity_progress", uniqueConstraints = {
        @UniqueConstraint(name = "uk_student_activity_progress", columnNames = {"student_id", "block_id"})
})

public class StudentActivityProgress {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "block_id", nullable = false)
    private LessonContentBlock block;

    @Column(nullable = false, updatable = false)
    private LocalDateTime completedAt;

    @PrePersist
    protected void onCreate() {
        completedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Student getStudent() { return student; }
    public void setStudent(Student student) { this.student = student; }
    public LessonContentBlock getBlock() { return block; }
    public void setBlock(LessonContentBlock block) { this.block = block; }
    public LocalDateTime getCompletedAt() { return completedAt; }
}
