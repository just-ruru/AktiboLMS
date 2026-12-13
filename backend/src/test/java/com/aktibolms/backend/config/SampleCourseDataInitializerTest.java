package com.aktibolms.backend.config;

import com.aktibolms.backend.entity.Course;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.repository.CourseModuleRepository;
import com.aktibolms.backend.repository.CourseRepository;
import com.aktibolms.backend.repository.LessonContentBlockRepository;
import com.aktibolms.backend.repository.LessonRepository;
import com.aktibolms.backend.repository.QuizRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Tests for sample course data initializer, covering its externally observable behavior.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:sample-course-tests;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.sample-data.enabled=true",
        "app.jwt.secret=test-secret-test-secret-test-secret-test-secret-test-secret-test-secret"
})

class SampleCourseDataInitializerTest {

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private CourseModuleRepository moduleRepository;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private LessonContentBlockRepository blockRepository;

    @Autowired
    private QuizRepository quizRepository;

    @Autowired
    private SampleCourseDataInitializer initializer;

    /**
     * Verifies seeds published sample courses and is idempotent.
     */
    @Test
    void seedsPublishedSampleCoursesAndIsIdempotent() throws Exception {
        List<String> expectedCodes = List.of("CSIT001", "CSIT002", "CSIT003");
        List<Course> courses = courseRepository.findAll().stream()
                .filter(course -> expectedCodes.contains(course.getCourseCode()))
                .toList();

        assertThat(courses).hasSize(3);
        assertThat(courses).allSatisfy(course -> {
            assertThat(course.getStatus()).isEqualTo(CourseStatus.PUBLISHED);
            var modules = moduleRepository
                    .findByCourseIdAndIsArchivedFalseAndIsPublishedTrueOrderBySequenceOrderAsc(course.getId());
            assertThat(modules).hasSize(1);
            var lessons = lessonRepository
                    .findByModuleIdAndPublishedTrueOrderBySequenceOrderAsc(modules.get(0).getId());
            assertThat(lessons).hasSize(1);
            assertThat(blockRepository.findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessons.get(0).getId()))
                    .isNotEmpty();
            assertThat(quizRepository.findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessons.get(0).getId()))
                    .hasSize(1);
        });

        long courseCount = courseRepository.count();
        initializer.run(new DefaultApplicationArguments());
        assertThat(courseRepository.count()).isEqualTo(courseCount);
    }
}
