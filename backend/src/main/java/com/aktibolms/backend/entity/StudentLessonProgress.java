package com.aktibolms.backend.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

/**
 * JPA entity representing student lesson progress state and its persistence relationships.
 */
@Entity
@Table(name = "student_lesson_progress", uniqueConstraints = {
        @UniqueConstraint(name = "uk_student_lesson_progress", columnNames = {"student_id", "lesson_id"})
})

public class StudentLessonProgress {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lesson_id", nullable = false)
    private Lesson lesson;

    @Column(nullable = false, updatable = false)
    private LocalDateTime completedAt;

    @PrePersist
    protected void onCreate() {
        completedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Student getStudent() { return student; }
    public void setStudent(Student student) { this.student = student; }
    public Lesson getLesson() { return lesson; }
    public void setLesson(Lesson lesson) { this.lesson = lesson; }
    public LocalDateTime getCompletedAt() { return completedAt; }
}
