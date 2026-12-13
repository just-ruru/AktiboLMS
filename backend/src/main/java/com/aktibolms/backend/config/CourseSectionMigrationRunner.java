package com.aktibolms.backend.config;

import com.aktibolms.backend.entity.CourseAssignment;
import com.aktibolms.backend.entity.CourseEnrollment;
import com.aktibolms.backend.repository.CourseAssignmentRepository;
import com.aktibolms.backend.repository.CourseEnrollmentRepository;
import com.aktibolms.backend.service.CourseAssignmentService;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * Backfills missing sections and legacy enrollments; an unassigned enrollment is migrated only when its course has one active section.
 */
@Component
@ConditionalOnProperty(name = "spring.jpa.hibernate.ddl-auto", havingValue = "update", matchIfMissing = true)
public class CourseSectionMigrationRunner implements ApplicationRunner {
    private static final String DEFAULT_SECTION = "A";

    private final CourseAssignmentRepository assignmentRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final CourseAssignmentService assignmentService;
    private final JdbcTemplate jdbcTemplate;

    public CourseSectionMigrationRunner(
            CourseAssignmentRepository assignmentRepository,
            CourseEnrollmentRepository enrollmentRepository,
            CourseAssignmentService assignmentService,
            JdbcTemplate jdbcTemplate) {
        this.assignmentRepository = assignmentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.assignmentService = assignmentService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<CourseAssignment> assignmentsWithoutSection = assignmentRepository.findBySectionIsNull();
        assignmentsWithoutSection.forEach(assignment -> assignment.setSection(DEFAULT_SECTION));
        assignmentRepository.saveAll(assignmentsWithoutSection);

        for (CourseEnrollment enrollment : enrollmentRepository.findByAssignmentIsNull()) {
            List<CourseAssignment> activeAssignments =
                    assignmentService.findActiveAssignments(enrollment.getCourse().getId());
            if (activeAssignments.size() == 1) {
                enrollment.setAssignment(activeAssignments.get(0));
                enrollmentRepository.save(enrollment);
            }
        }

        dropLegacyIndexesIfNeeded();
    }

    private void dropLegacyIndexesIfNeeded() {
        String database = jdbcTemplate.execute(
                (ConnectionCallback<String>) connection -> connection.getMetaData().getDatabaseProductName());
        if (database == null || !database.toLowerCase(Locale.ROOT).contains("mysql")) {
            return;
        }

        dropIndex("course_assignments", "uk_course_assignment_instructor_term");
        dropIndex("course_enrollments", "uk_enrollment_student_course");
        jdbcTemplate.execute("ALTER TABLE course_assignments MODIFY section VARCHAR(50) NOT NULL");
        dropColumn("course_assignments", "role");
    }

    private void dropIndex(String table, String index) {
        Integer indexCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.statistics "
                        + "WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?",
                Integer.class,
                table,
                index);
        if (indexCount != null && indexCount > 0) {
            jdbcTemplate.execute("ALTER TABLE " + table + " DROP INDEX " + index);
        }
    }

    private void dropColumn(String table, String column) {
        Integer columnCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.columns "
                        + "WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?",
                Integer.class,
                table,
                column);
        if (columnCount != null && columnCount > 0) {
            jdbcTemplate.execute("ALTER TABLE " + table + " DROP COLUMN " + column);
        }
    }
}
