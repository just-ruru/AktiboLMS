package com.aktibolms.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.aktibolms.backend.dto.request.CourseAssignmentRequest;
import com.aktibolms.backend.dto.request.ContentBlockRequest;
import com.aktibolms.backend.dto.request.CourseModuleRequest;
import com.aktibolms.backend.dto.request.CourseRequest;
import com.aktibolms.backend.dto.request.EnrollmentRequest;
import com.aktibolms.backend.dto.request.LessonRequest;
import com.aktibolms.backend.dto.request.QuizRequest;
import com.aktibolms.backend.dto.request.QuizSubmissionRequest;
import com.aktibolms.backend.dto.response.CourseAssignmentResponse;
import com.aktibolms.backend.dto.response.CourseModuleResponse;
import com.aktibolms.backend.dto.response.CourseResponse;
import com.aktibolms.backend.dto.response.ContentBlockResponse;
import com.aktibolms.backend.dto.response.EnrollmentResponse;
import com.aktibolms.backend.dto.response.LessonResponse;
import com.aktibolms.backend.dto.response.QuizResponse;
import com.aktibolms.backend.entity.Course;
import com.aktibolms.backend.entity.CourseEnrollment;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.entity.ContentBlockType;
import com.aktibolms.backend.entity.Instructor;
import com.aktibolms.backend.entity.ProgressStatus;
import com.aktibolms.backend.entity.Student;
import com.aktibolms.backend.entity.StudentProgress;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.CourseAssignmentRepository;
import com.aktibolms.backend.repository.CourseModuleRepository;
import com.aktibolms.backend.repository.CourseRepository;
import com.aktibolms.backend.repository.CourseEnrollmentRepository;
import com.aktibolms.backend.repository.InstructorRepository;
import com.aktibolms.backend.repository.StudentRepository;
import com.aktibolms.backend.repository.StudentProgressRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Tests for course module service, covering its externally observable behavior.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:course-module-tests;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.jwt.secret=test-secret-test-secret-test-secret-test-secret-test-secret-test-secret"
})

@ActiveProfiles("test")
@Transactional
@DisplayName("Course and module services")
class CourseModuleServiceTest {

    @Autowired
    private CourseService courseService;

    @Autowired
    private CourseModuleService moduleService;

    @Autowired
    private CourseAssignmentService assignmentService;

    @Autowired
    private LessonContentBlockService contentBlockService;

    @Autowired
    private QuizService quizService;

    @Autowired
    private LessonService lessonService;

    @Autowired
    private LessonProgressService lessonProgressService;

    @Autowired
    private LessonAccessService lessonAccessService;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private CourseModuleRepository moduleRepository;

    @Autowired
    private CourseAssignmentRepository assignmentRepository;

    @Autowired
    private InstructorRepository instructorRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private CourseEnrollmentRepository enrollmentRepository;

    @Autowired
    private StudentProgressRepository studentProgressRepository;

    @Autowired
    private EnrollmentService enrollmentService;

    @Autowired
    private ProgressService progressService;

    /**
     * Verifies course crud.
     */
    @Test
    @DisplayName("course CRUD creates, updates, and archives without hard deletion")
    void courseCrud() {
        CourseResponse created = courseService.createCourse(courseRequest("CS101"));
        assertThat(created.getStatus()).isEqualTo(CourseStatus.DRAFT);
        assertThat(created.getCreatedAt()).isNotNull();
        assertThat(courseService.getManageCourseById(created.getId()).getStatus())
                .isEqualTo(CourseStatus.DRAFT);
        assertThatThrownBy(() -> courseService.getCourseById(created.getId()))
                .isInstanceOf(ResourceNotFoundException.class);

        CourseRequest update = courseRequest("CS101");
        update.setCourseTitle("Updated course");
        update.setStatus(CourseStatus.PUBLISHED);
        CourseResponse updated = courseService.updateCourse(created.getId(), update);
        assertThat(updated.getCourseTitle()).isEqualTo("Updated course");
        assertThat(updated.getStatus()).isEqualTo(CourseStatus.PUBLISHED);

        courseService.archiveCourse(created.getId());
        assertThat(courseRepository.findById(created.getId()).orElseThrow().getStatus())
                .isEqualTo(CourseStatus.ARCHIVED);
        assertThatThrownBy(() -> courseService.getCourseById(created.getId()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    /**
     * Verifies course enrollment code.
     */
    @Test
    @DisplayName("course access code is hashed and required only when enrolling")
    void courseEnrollmentCode() {
        CourseRequest request = courseRequest("CS105");
        request.setStatus(CourseStatus.PUBLISHED);
        request.setRequireEnrollmentCode(true);
        request.setEnrollmentCode("JOIN-42");
        CourseResponse created = courseService.createCourse(request);
        assignTestSection(created.getId());

        assertThat(created.isRequireEnrollmentCode()).isTrue();
        Course storedCourse = courseRepository.findById(created.getId()).orElseThrow();
        assertThat(storedCourse.getEnrollmentCodeHash()).isNotEqualTo("JOIN-42");

        Student student = studentRepository.save(new Student(
                "STU-105", "Jamie", "Lee", "jamie105@example.com", "hashed-password", null));
        EnrollmentRequest enrollment = new EnrollmentRequest();
        enrollment.setStudentId(student.getId());
        enrollment.setCourseId(created.getId());
        enrollment.setEnrollmentCode("wrong");

        assertThatThrownBy(() -> enrollmentService.enroll(enrollment))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("code");
        assertThat(enrollmentRepository.findByStudentIdAndCourseId(student.getId(), created.getId()))
                .isEmpty();

        enrollment.setEnrollmentCode("JOIN-42");
        EnrollmentResponse enrolled = enrollmentService.enroll(enrollment);
        assertThat(enrolled.getCourseId()).isEqualTo(created.getId());
    }

    /**
     * Verifies required enrollment code validation.
     */
    @Test
    @DisplayName("required enrollment codes reject blank and too-short values")
    void requiredEnrollmentCodeValidation() {
        CourseRequest request = courseRequest("CS107");
        request.setRequireEnrollmentCode(true);
        request.setEnrollmentCode("  ");

        assertThatThrownBy(() -> courseService.createCourse(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("required");

        request.setEnrollmentCode("abc");
        assertThatThrownBy(() -> courseService.createCourse(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("4 characters");
    }

    /**
     * Verifies module crud.
     */
    @Test
    @DisplayName("modules are ordered, reject duplicate sequence, and can be archived")
    void moduleCrud() {
        CourseRequest publishedCourse = courseRequest("CS102");
        publishedCourse.setStatus(CourseStatus.PUBLISHED);
        Long courseId = courseService.createCourse(publishedCourse).getId();
        CourseModuleResponse later = moduleService.createModule(courseId, moduleRequest("Second", 2));
        moduleService.createModule(courseId, moduleRequest("First", 1));

        CourseModuleRequest update = moduleRequest("Updated second", 3);
        update.setPublished(true);
        CourseModuleResponse updated = moduleService.updateModule(courseId, later.getId(), update);
        assertThat(updated.getModuleTitle()).isEqualTo("Updated second");
        assertThat(updated.isPublished()).isTrue();

        List<CourseModuleResponse> modules = moduleService.getModules(courseId);
        assertThat(modules).extracting(CourseModuleResponse::getSequenceOrder).containsExactly(1, 3);
        assertThat(moduleService.getPublishedModules(courseId))
                .extracting(CourseModuleResponse::getSequenceOrder)
                .containsExactly(3);

        assertThatThrownBy(() -> moduleService.createModule(courseId, moduleRequest("Duplicate", 3)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("sequence order");

        moduleService.archiveModule(courseId, later.getId());
        assertThat(moduleService.getModules(courseId)).extracting(CourseModuleResponse::getId)
                .doesNotContain(later.getId());
        assertThat(moduleRepository.findById(later.getId()).orElseThrow().isArchived()).isTrue();
    }

    /**
     * Verifies instructor assignments.
     */
    @Test
    @DisplayName("course assignments retain term details and can be removed and reactivated")
    void instructorAssignments() {
        CourseRequest publishedCourse = courseRequest("CS103");
        publishedCourse.setStatus(CourseStatus.PUBLISHED);
        Long courseId = courseService.createCourse(publishedCourse).getId();
        Instructor instructor = instructorRepository.save(new Instructor(
                "FAC-001", "Alex", "Santos", "alex@example.com", "hashed-password", null));
        CourseAssignmentRequest request = new CourseAssignmentRequest();
        request.setInstructorId(instructor.getId());
        request.setSemester("First");
        request.setAcademicYear("2026-2027");
        request.setSection("A");

        CourseAssignmentResponse created = assignmentService.assignInstructor(courseId, request);
        assertThat(assignmentService.getAssignments(courseId)).hasSize(1);
        assertThat(created.getInstructorCode()).isEqualTo("FAC-001");
        assertThat(created.getInstructorName()).isEqualTo("Alex Santos");
        assertThat(created.getSection()).isEqualTo("A");
        assertThat(assignmentService.getAllAssignments()).hasSize(1);

        assignmentService.removeAssignment(courseId, created.getId());
        assertThat(assignmentService.getAssignments(courseId)).isEmpty();

        CourseAssignmentResponse reactivated = assignmentService.assignInstructor(courseId, request);
        assertThat(reactivated.getId()).isEqualTo(created.getId());
        assertThat(assignmentRepository.findById(created.getId()).orElseThrow().isActive()).isTrue();
    }

    /**
     * Verifies instructors have independent sections.
     */
    @Test
    @DisplayName("different instructors can handle the same course and section label")
    void instructorsHaveIndependentSections() {
        CourseRequest publishedCourse = courseRequest("CS110");
        publishedCourse.setStatus(CourseStatus.PUBLISHED);
        Long courseId = courseService.createCourse(publishedCourse).getId();
        Instructor firstInstructor = createTestInstructor();
        Instructor secondInstructor = createTestInstructor();

        CourseAssignmentResponse first = assignmentService.assignInstructor(
                courseId, sectionRequest(firstInstructor.getId(), "A"));
        CourseAssignmentResponse second = assignmentService.assignInstructor(
                courseId, sectionRequest(secondInstructor.getId(), "A"));
        CourseRequest anotherCourse = courseRequest("CS112");
        anotherCourse.setStatus(CourseStatus.PUBLISHED);
        Long anotherCourseId = courseService.createCourse(anotherCourse).getId();
        assignmentService.assignInstructor(
                anotherCourseId, sectionRequest(firstInstructor.getId(), "B"));

        assertThat(first.getId()).isNotEqualTo(second.getId());
        assertThat(first.getSection()).isEqualTo(second.getSection());
        assertThat(assignmentService.getAssignments(courseId)).hasSize(2);
        assertThat(courseService.getInstructorCourses(
                        firstInstructor.getId(), PageRequest.of(0, 100))
                .getContent())
                .extracting(CourseResponse::getId)
                .containsExactlyInAnyOrder(courseId, anotherCourseId);
        assertThat(courseService.getInstructorCourses(
                        secondInstructor.getId(), PageRequest.of(0, 100))
                .getContent())
                .extracting(CourseResponse::getId)
                .containsExactly(courseId);
    }

    /**
     * Verifies activity publishing visibility.
     */
    @Test
    @DisplayName("draft activities stay hidden until published with their course and module")
    void activityPublishingVisibility() {
        Long courseId = courseService.createCourse(courseRequest("CS104")).getId();
        Long instructorId = assignTestSection(courseId);
        CourseModuleRequest moduleRequest = moduleRequest("Draft module", 1);
        moduleRequest.setPublished(true);
        Long moduleId = moduleService.createModule(courseId, moduleRequest, instructorId).getId();

        ContentBlockRequest blockRequest = new ContentBlockRequest();
        blockRequest.setBlockType(ContentBlockType.CODE);
        blockRequest.setLanguage("java");
        blockRequest.setTitle("Draft activity");
        blockRequest.setContent("Lesson text");
        blockRequest.setSequenceOrder(1);
        var block = contentBlockService.create(courseId, moduleId, blockRequest);

        QuizRequest quizRequest = new QuizRequest();
        quizRequest.setTitle("Draft quiz");
        quizRequest.setQuestionsJson("[]");
        quizRequest.setPassingScore(70);
        var quiz = quizService.create(courseId, moduleId, quizRequest);

        assertThat(quiz.getSequenceOrder()).isEqualTo(2);
        ContentBlockRequest duplicateActivityOrder = new ContentBlockRequest();
        duplicateActivityOrder.setBlockType(ContentBlockType.TEXT);
        duplicateActivityOrder.setTitle("Duplicate position");
        duplicateActivityOrder.setContent("Should not be saved");
        duplicateActivityOrder.setSequenceOrder(2);
        assertThatThrownBy(() -> contentBlockService.create(courseId, moduleId, duplicateActivityOrder))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("sequence");

        assertThat(contentBlockService.listForManagement(courseId, moduleId)).hasSize(1);
        assertThat(quizService.listForManagement(courseId, moduleId)).hasSize(1);
        assertThatThrownBy(() -> contentBlockService.listPublished(courseId, moduleId))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> quizService.get(quiz.getId()))
                .isInstanceOf(ResourceNotFoundException.class);

        CourseRequest publishCourse = courseRequest("CS104");
        publishCourse.setStatus(CourseStatus.PUBLISHED);
        courseService.updateCourse(courseId, publishCourse);

        assertThat(contentBlockService.listPublished(courseId, moduleId)).isEmpty();
        assertThat(quizService.list(courseId, moduleId)).isEmpty();

        blockRequest.setPublished(true);
        contentBlockService.update(courseId, moduleId, block.getId(), blockRequest);
        quizRequest.setPublished(true);
        quizRequest.setQuestionsJson("[{\"prompt\":\"Which option?\",\"options\":[\"A\",\"B\"],\"correctIndex\":1}]");
        quizService.update(courseId, moduleId, quiz.getId(), quizRequest);

        assertThat(contentBlockService.listPublished(courseId, moduleId))
                .extracting(ContentBlockResponse::isPublished)
                .containsExactly(true);
        assertThat(contentBlockService.listPublished(courseId, moduleId).get(0).getLanguage())
                .isEqualTo("java");
        assertThat(quizService.list(courseId, moduleId))
                .extracting(QuizResponse::isPublished)
                .containsExactly(true);
        assertThat(quizService.list(courseId, moduleId).get(0).getQuestionsJson())
                .doesNotContain("correctIndex");
        assertThat(quizService.get(quiz.getId()).getQuestionsJson())
                .doesNotContain("correctIndex");
        assertThat(quizService.listForManagement(courseId, moduleId).get(0).getQuestionsJson())
                .contains("correctIndex");

        Student student = studentRepository.save(new Student(
                "STU-QUIZ", "Quiz", "Learner", "quiz-learner@example.com", "hashed-password", null));
        EnrollmentRequest enrollmentRequest = new EnrollmentRequest();
        enrollmentRequest.setStudentId(student.getId());
        enrollmentRequest.setCourseId(courseId);
        enrollmentService.enroll(enrollmentRequest);
        QuizSubmissionRequest submission = new QuizSubmissionRequest();
        submission.setStudentId(student.getId());
        submission.setAnswersJson("[1]");
        assertThat(quizService.submit(quiz.getId(), submission))
                .containsEntry("questionResults", List.of(true))
                .containsEntry("score", 1);
    }

    /**
     * Verifies lesson crud and publishing visibility.
     */
    @Test
    @DisplayName("lessons are ordered and controlled by publication status")
    void lessonCrudAndPublishingVisibility() {
        Long courseId = courseService.createCourse(courseRequest("CS105")).getId();
        CourseModuleRequest moduleRequest = moduleRequest("Learning unit", 1);
        moduleRequest.setPublished(true);
        Long moduleId = moduleService.createModule(courseId, moduleRequest).getId();

        LessonRequest request = new LessonRequest();
        request.setTitle("Introduction");
        request.setDescription("A short first lesson");
        request.setSequenceOrder(1);
        request.setPublished(true);
        LessonResponse created = lessonService.create(courseId, moduleId, request);

        assertThat(lessonService.listForManagement(courseId, moduleId))
                .extracting(LessonResponse::getTitle)
                .containsExactly("Introduction");
        assertThatThrownBy(() -> lessonService.listPublished(courseId, moduleId))
                .isInstanceOf(ResourceNotFoundException.class);

        LessonRequest duplicatePosition = new LessonRequest();
        duplicatePosition.setTitle("Second lesson");
        duplicatePosition.setSequenceOrder(1);
        assertThatThrownBy(() -> lessonService.create(courseId, moduleId, duplicatePosition))
                .isInstanceOf(IllegalArgumentException.class);

        CourseRequest publishCourse = courseRequest("CS105");
        publishCourse.setStatus(CourseStatus.PUBLISHED);
        courseService.updateCourse(courseId, publishCourse);

        assertThat(lessonService.listPublished(courseId, moduleId)).hasSize(1);
        request.setPublished(false);
        lessonService.update(courseId, moduleId, created.getId(), request);
        assertThat(lessonService.listPublished(courseId, moduleId)).isEmpty();
        assertThatThrownBy(() -> lessonService.getPublished(courseId, moduleId, created.getId()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    /**
     * Verifies lesson activities are scoped to their lesson.
     */
    @Test
    @DisplayName("activities can belong to a lesson and are listed only in its lesson route")
    void lessonActivitiesAreScopedToTheirLesson() {
        CourseRequest courseRequest = courseRequest("CS108");
        courseRequest.setStatus(CourseStatus.PUBLISHED);
        Long courseId = courseService.createCourse(courseRequest).getId();
        Long instructorId = assignTestSection(courseId);
        CourseModuleRequest moduleRequest = moduleRequest("Learning unit", 1);
        moduleRequest.setPublished(true);
        Long moduleId = moduleService.createModule(courseId, moduleRequest, instructorId).getId();
        Student student = studentRepository.save(new Student(
                "STU-LESSON-ACTIVITY", "Lesson", "Activity Learner",
                "lesson-activity@example.com", "hashed-password", null));
        EnrollmentRequest enrollmentRequest = new EnrollmentRequest();
        enrollmentRequest.setStudentId(student.getId());
        enrollmentRequest.setCourseId(courseId);
        enrollmentService.enroll(enrollmentRequest);

        LessonRequest lessonRequest = new LessonRequest();
        lessonRequest.setTitle("Variables");
        lessonRequest.setSequenceOrder(1);
        lessonRequest.setPublished(true);
        Long lessonId = lessonService.create(courseId, moduleId, lessonRequest).getId();

        ContentBlockRequest blockRequest = new ContentBlockRequest();
        blockRequest.setBlockType(ContentBlockType.CODE);
        blockRequest.setTitle("Try a variable");
        blockRequest.setContent("int count = 3;");
        blockRequest.setSequenceOrder(1);
        blockRequest.setLessonId(lessonId);
        blockRequest.setPublished(true);
        var block = contentBlockService.create(courseId, moduleId, blockRequest);

        QuizRequest quizRequest = new QuizRequest();
        quizRequest.setTitle("Recall check");
        quizRequest.setQuestionsJson("[{\"prompt\":\"Count?\",\"options\":[\"2\",\"3\"],\"correctIndex\":1}]");
        quizRequest.setPassingScore(70);
        quizRequest.setSequenceOrder(2);
        quizRequest.setLessonId(lessonId);
        quizRequest.setPublished(true);
        var quiz = quizService.create(courseId, moduleId, quizRequest);

        assertThat(block.getLessonId()).isEqualTo(lessonId);
        assertThat(quiz.getLessonId()).isEqualTo(lessonId);
        assertThat(contentBlockService.listPublished(courseId, moduleId)).isEmpty();
        assertThat(quizService.list(courseId, moduleId)).isEmpty();
        assertThat(contentBlockService.listPublishedForLesson(courseId, moduleId, lessonId, student.getId()))
                .extracting(ContentBlockResponse::getId)
                .containsExactly(block.getId());
        assertThat(quizService.listPublishedForLesson(courseId, moduleId, lessonId, student.getId()))
                .extracting(QuizResponse::getId)
                .containsExactly(quiz.getId());
        assertThat(contentBlockService.listForLessonManagement(courseId, moduleId, lessonId))
                .hasSize(1);
        assertThat(quizService.listForLessonManagement(courseId, moduleId, lessonId))
                .hasSize(1);

        assertThat(lessonService.listPublished(courseId, moduleId, student.getId()))
                .extracting(LessonResponse::getId)
                .containsExactly(lessonId);
        assertThat(contentBlockService.listPublishedForLesson(courseId, moduleId, lessonId, student.getId()))
                .hasSize(1);

        CourseModuleRequest otherModuleRequest = moduleRequest("Another unit", 2);
        Long otherModuleId = moduleService.createModule(courseId, otherModuleRequest).getId();
        LessonRequest otherLessonRequest = new LessonRequest();
        otherLessonRequest.setTitle("Different module lesson");
        otherLessonRequest.setSequenceOrder(1);
        Long otherLessonId = lessonService.create(courseId, otherModuleId, otherLessonRequest).getId();
        blockRequest.setLessonId(otherLessonId);
        blockRequest.setSequenceOrder(3);
        assertThatThrownBy(() -> contentBlockService.create(courseId, moduleId, blockRequest))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Lesson not found");
    }

    /**
     * Verifies activity sequence positions are scoped to lessons.
     */
    @Test
    @DisplayName("activity sequence positions are scoped to each lesson")
    void activitySequencePositionsAreScopedToLessons() {
        Long courseId = courseService.createCourse(courseRequest("CS112")).getId();
        Long moduleId = moduleService.createModule(courseId, moduleRequest("Sequenced lessons", 1)).getId();

        LessonRequest firstLessonRequest = new LessonRequest();
        firstLessonRequest.setTitle("First lesson");
        firstLessonRequest.setSequenceOrder(1);
        Long firstLessonId = lessonService.create(courseId, moduleId, firstLessonRequest).getId();

        LessonRequest secondLessonRequest = new LessonRequest();
        secondLessonRequest.setTitle("Second lesson");
        secondLessonRequest.setSequenceOrder(2);
        Long secondLessonId = lessonService.create(courseId, moduleId, secondLessonRequest).getId();

        ContentBlockRequest firstLessonBlock = new ContentBlockRequest();
        firstLessonBlock.setBlockType(ContentBlockType.TEXT);
        firstLessonBlock.setTitle("First lesson activity");
        firstLessonBlock.setContent("First lesson content");
        firstLessonBlock.setSequenceOrder(1);
        firstLessonBlock.setLessonId(firstLessonId);
        contentBlockService.create(courseId, moduleId, firstLessonBlock);

        ContentBlockRequest secondLessonBlock = new ContentBlockRequest();
        secondLessonBlock.setBlockType(ContentBlockType.TEXT);
        secondLessonBlock.setTitle("Second lesson activity");
        secondLessonBlock.setContent("Second lesson content");
        secondLessonBlock.setSequenceOrder(1);
        secondLessonBlock.setLessonId(secondLessonId);
        contentBlockService.create(courseId, moduleId, secondLessonBlock);

        QuizRequest secondLessonQuiz = new QuizRequest();
        secondLessonQuiz.setTitle("Second lesson quiz");
        secondLessonQuiz.setQuestionsJson("[{\"prompt\":\"Question?\",\"options\":[\"A\",\"B\"],\"correctIndex\":0}]");
        secondLessonQuiz.setPassingScore(70);
        secondLessonQuiz.setLessonId(secondLessonId);
        assertThat(quizService.create(courseId, moduleId, secondLessonQuiz).getSequenceOrder()).isEqualTo(2);

        QuizRequest duplicateFirstLessonQuiz = new QuizRequest();
        duplicateFirstLessonQuiz.setTitle("Duplicate first lesson quiz");
        duplicateFirstLessonQuiz.setQuestionsJson("[{\"prompt\":\"Question?\",\"options\":[\"A\",\"B\"],\"correctIndex\":0}]");
        duplicateFirstLessonQuiz.setPassingScore(70);
        duplicateFirstLessonQuiz.setSequenceOrder(1);
        duplicateFirstLessonQuiz.setLessonId(firstLessonId);
        assertThatThrownBy(() -> quizService.create(courseId, moduleId, duplicateFirstLessonQuiz))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("sequence order");

        ContentBlockRequest duplicateSecondLessonBlock = new ContentBlockRequest();
        duplicateSecondLessonBlock.setBlockType(ContentBlockType.TEXT);
        duplicateSecondLessonBlock.setTitle("Duplicate second lesson activity");
        duplicateSecondLessonBlock.setContent("Duplicate content");
        duplicateSecondLessonBlock.setSequenceOrder(2);
        duplicateSecondLessonBlock.setLessonId(secondLessonId);
        assertThatThrownBy(() -> contentBlockService.create(courseId, moduleId, duplicateSecondLessonBlock))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("sequence order");
    }

    /**
     * Verifies student modules are scoped to enrolled instructor.
     */
    @Test
    @DisplayName("students can access only modules owned by their enrolled instructor")
    void studentModulesAreScopedToEnrolledInstructor() {
        CourseRequest courseRequest = courseRequest("CS110");
        courseRequest.setStatus(CourseStatus.PUBLISHED);
        Long courseId = courseService.createCourse(courseRequest).getId();
        Student student = studentRepository.save(new Student(
                "STU-SCOPED-MODULE", "Scoped", "Learner",
                "scoped-learner@example.com", "hashed-password", null));
        CourseEnrollment legacyEnrollment = new CourseEnrollment();
        legacyEnrollment.setStudent(student);
        legacyEnrollment.setCourse(courseRepository.findById(courseId).orElseThrow());
        enrollmentRepository.save(legacyEnrollment);

        Instructor firstInstructor = createTestInstructor();
        Instructor secondInstructor = createTestInstructor();
        Long firstAssignmentId = assignmentService.assignInstructor(
                courseId, sectionRequest(firstInstructor.getId(), "A")).getId();
        assertThat(enrollmentRepository.findByStudentIdAndAssignmentId(student.getId(), firstAssignmentId))
                .isPresent();
        assignmentService.assignInstructor(courseId, sectionRequest(secondInstructor.getId(), "B"));

        CourseModuleRequest firstModuleRequest = moduleRequest("Instructor A content", 1);
        firstModuleRequest.setPublished(true);
        Long firstModuleId = moduleService.createModule(
                courseId, firstModuleRequest, firstInstructor.getId()).getId();
        CourseModuleRequest secondModuleRequest = moduleRequest("Instructor B content", 1);
        secondModuleRequest.setPublished(true);
        Long secondModuleId = moduleService.createModule(
                courseId, secondModuleRequest, secondInstructor.getId()).getId();
        CourseModuleRequest legacyModuleRequest = moduleRequest("Unassigned legacy content", 2);
        legacyModuleRequest.setPublished(true);
        Long legacyModuleId = moduleService.createModule(courseId, legacyModuleRequest).getId();

        EnrollmentRequest enrollmentRequest = new EnrollmentRequest();
        enrollmentRequest.setStudentId(student.getId());
        enrollmentRequest.setCourseId(courseId);
        enrollmentRequest.setAssignmentId(firstAssignmentId);
        enrollmentService.enroll(enrollmentRequest);

        assertThat(moduleService.getPublishedModules(courseId, student.getId()))
                .extracting(CourseModuleResponse::getId)
                .containsExactly(firstModuleId);
        assertThat(lessonAccessService.canAccessModule(courseId, firstModuleId, student.getId())).isTrue();
        assertThat(lessonAccessService.canAccessModule(courseId, secondModuleId, student.getId())).isFalse();
        assertThat(lessonAccessService.canAccessModule(courseId, legacyModuleId, student.getId())).isFalse();
    }

    /**
     * Verifies course analytics are scoped to instructor assignments.
     */
    @Test
    @DisplayName("course analytics report only this instructor's learners and scores")
    void courseAnalyticsAreScopedToInstructorAssignments() {
        CourseRequest courseRequest = courseRequest("CS111");
        courseRequest.setStatus(CourseStatus.PUBLISHED);
        Long courseId = courseService.createCourse(courseRequest).getId();
        Instructor firstInstructor = createTestInstructor();
        Instructor secondInstructor = createTestInstructor();
        Long firstAssignmentId = assignmentService.assignInstructor(
                courseId, sectionRequest(firstInstructor.getId(), "A")).getId();
        Long secondAssignmentId = assignmentService.assignInstructor(
                courseId, sectionRequest(secondInstructor.getId(), "B")).getId();

        CourseModuleRequest firstModuleRequest = moduleRequest("Instructor A analytics", 1);
        firstModuleRequest.setPublished(true);
        Long firstModuleId = moduleService.createModule(
                courseId, firstModuleRequest, firstInstructor.getId()).getId();
        CourseModuleRequest secondModuleRequest = moduleRequest("Instructor B analytics", 1);
        secondModuleRequest.setPublished(true);
        moduleService.createModule(courseId, secondModuleRequest, secondInstructor.getId());

        Student firstStudent = studentRepository.save(new Student(
                "STU-ANALYTICS-A", "First", "Learner",
                "analytics-a@example.com", "hashed-password", null));
        Student secondStudent = studentRepository.save(new Student(
                "STU-ANALYTICS-B", "Second", "Learner",
                "analytics-b@example.com", "hashed-password", null));
        Student unassignedStudent = studentRepository.save(new Student(
                "STU-ANALYTICS-UNASSIGNED", "Unassigned", "Learner",
                "analytics-unassigned@example.com", "hashed-password", null));
        enroll(firstStudent.getId(), courseId, firstAssignmentId);
        enroll(secondStudent.getId(), courseId, secondAssignmentId);
        CourseEnrollment unassignedEnrollment = new CourseEnrollment();
        unassignedEnrollment.setStudent(unassignedStudent);
        unassignedEnrollment.setCourse(courseRepository.findById(courseId).orElseThrow());
        enrollmentRepository.save(unassignedEnrollment);

        StudentProgress progress = new StudentProgress();
        progress.setStudent(firstStudent);
        progress.setModule(moduleRepository.findById(firstModuleId).orElseThrow());
        progress.setStatus(ProgressStatus.COMPLETED);
        studentProgressRepository.save(progress);

        QuizRequest quizRequest = new QuizRequest();
        quizRequest.setTitle("Instructor A quiz");
        quizRequest.setQuestionsJson("[{\"prompt\":\"Answer?\",\"options\":[\"Yes\",\"No\"],\"correctIndex\":0}]");
        quizRequest.setPassingScore(100);
        quizRequest.setSequenceOrder(1);
        quizRequest.setPublished(true);
        Long quizId = quizService.create(courseId, firstModuleId, quizRequest).getId();
        QuizSubmissionRequest submission = new QuizSubmissionRequest();
        submission.setStudentId(firstStudent.getId());
        submission.setAnswersJson("[0]");
        quizService.submit(quizId, submission);

        Map<String, Object> analytics = progressService.getCourseAnalytics(courseId, firstInstructor.getId());
        assertThat(analytics).containsEntry("enrollmentCount", 1)
                .containsEntry("activeEnrollmentCount", 1L)
                .containsEntry("publishedModuleCount", 1)
                .containsEntry("averageProgressPercent", 100L)
                .containsEntry("averageQuizScorePercent", 100L)
                .containsEntry("unassignedEnrollmentCount", 1L)
                .containsEntry("quizAttemptCount", 1);
        List<?> learners = (List<?>) analytics.get("learners");
        assertThat(learners).hasSize(1);
        assertThat(((Map<?, ?>) learners.get(0)).get("studentId")).isEqualTo(firstStudent.getId());
    }

    /**
     * Verifies lesson progress does not lock later lessons.
     */
    @Test
    @DisplayName("lesson completion tracks all activities without locking later published lessons")
    void lessonProgressDoesNotLockLaterLessons() {
        CourseRequest courseRequest = courseRequest("CS109");
        courseRequest.setStatus(CourseStatus.PUBLISHED);
        Long courseId = courseService.createCourse(courseRequest).getId();
        Long instructorId = assignTestSection(courseId);
        CourseModuleRequest moduleRequest = moduleRequest("Sequenced lessons", 1);
        moduleRequest.setPublished(true);
        Long moduleId = moduleService.createModule(courseId, moduleRequest, instructorId).getId();
        Student student = studentRepository.save(new Student(
                "STU-LESSON-PROGRESS", "Progress", "Learner",
                "lesson-progress@example.com", "hashed-password", null));
        EnrollmentRequest enrollmentRequest = new EnrollmentRequest();
        enrollmentRequest.setStudentId(student.getId());
        enrollmentRequest.setCourseId(courseId);
        enrollmentService.enroll(enrollmentRequest);

        LessonRequest firstLessonRequest = new LessonRequest();
        firstLessonRequest.setTitle("Recall and read");
        firstLessonRequest.setSequenceOrder(1);
        firstLessonRequest.setPublished(true);
        LessonResponse firstLesson = lessonService.create(courseId, moduleId, firstLessonRequest);
        LessonRequest secondLessonRequest = new LessonRequest();
        secondLessonRequest.setTitle("Next lesson");
        secondLessonRequest.setSequenceOrder(2);
        secondLessonRequest.setPublished(true);
        LessonResponse secondLesson = lessonService.create(courseId, moduleId, secondLessonRequest);

        ContentBlockRequest blockRequest = new ContentBlockRequest();
        blockRequest.setBlockType(ContentBlockType.TEXT);
        blockRequest.setTitle("Read a concept");
        blockRequest.setContent("A short concept.");
        blockRequest.setSequenceOrder(1);
        blockRequest.setLessonId(firstLesson.getId());
        blockRequest.setPublished(true);
        var block = contentBlockService.create(courseId, moduleId, blockRequest);

        QuizRequest quizRequest = new QuizRequest();
        quizRequest.setTitle("Recall question");
        quizRequest.setQuestionsJson("[{\"prompt\":\"Which?\",\"options\":[\"Correct\",\"Other\"],\"correctIndex\":0}]");
        quizRequest.setPassingScore(100);
        quizRequest.setSequenceOrder(2);
        quizRequest.setLessonId(firstLesson.getId());
        quizRequest.setPublished(true);
        var quiz = quizService.create(courseId, moduleId, quizRequest);

        ContentBlockRequest nextBlockRequest = new ContentBlockRequest();
        nextBlockRequest.setBlockType(ContentBlockType.TEXT);
        nextBlockRequest.setTitle("Second lesson material");
        nextBlockRequest.setContent("Another short concept.");
        nextBlockRequest.setSequenceOrder(3);
        nextBlockRequest.setLessonId(secondLesson.getId());
        nextBlockRequest.setPublished(true);
        var nextBlock = contentBlockService.create(courseId, moduleId, nextBlockRequest);

        var firstLessonEntity =
                lessonAccessService.findPublishedLesson(courseId, moduleId, firstLesson.getId());
        var secondLessonEntity =
                lessonAccessService.findPublishedLesson(courseId, moduleId, secondLesson.getId());
        assertThat(lessonAccessService.canAccess(firstLessonEntity, student.getId())).isTrue();
        assertThat(lessonAccessService.canAccess(secondLessonEntity, student.getId())).isTrue();
        assertThat(lessonProgressService.getProgress(
                courseId, moduleId, firstLesson.getId(), student.getId()))
                .containsEntry("completed", false)
                .containsEntry("completedActivities", 0);

        assertThat(lessonProgressService.completeBlock(
                courseId, moduleId, firstLesson.getId(), block.getId(), student.getId()))
                .containsEntry("completed", false)
                .containsEntry("completedActivities", 0);
        assertThat(lessonAccessService.canAccess(secondLessonEntity, student.getId())).isTrue();

        QuizSubmissionRequest submission = new QuizSubmissionRequest();
        submission.setStudentId(student.getId());
        submission.setAnswersJson("[0]");
        assertThat(quizService.submit(quiz.getId(), submission)).containsEntry("passed", true);
        assertThat(lessonProgressService.getProgress(
                courseId, moduleId, firstLesson.getId(), student.getId()))
                .containsEntry("completed", true)
                .containsEntry("completedActivities", 1);
        assertThat(lessonProgressService.getProgress(
                courseId, moduleId, secondLesson.getId(), student.getId()))
                .containsEntry("completed", true)
                .containsEntry("completedActivities", 0)
                .containsEntry("totalActivities", 0);
        assertThat(lessonAccessService.canAccess(secondLessonEntity, student.getId())).isTrue();
        assertThat(lessonProgressService.completeBlock(
                courseId, moduleId, secondLesson.getId(), nextBlock.getId(), student.getId()))
                .containsEntry("completed", true);
        assertThat(studentProgressRepository.findByStudentIdAndModuleId(student.getId(), moduleId))
                .isPresent()
                .get()
                .extracting(StudentProgress::getStatus)
                .isEqualTo(ProgressStatus.COMPLETED);
    }

    private CourseRequest courseRequest(String code) {
        CourseRequest request = new CourseRequest();
        request.setCourseCode(code);
        request.setCourseTitle("Introduction to computing");
        request.setDescription("Course description");
        request.setUnits(3);
        return request;
    }

    private Long assignTestSection(Long courseId) {
        Instructor instructor = createTestInstructor();
        assignmentService.assignInstructor(courseId, sectionRequest(instructor.getId(), "A"));
        return instructor.getId();
    }

    private void enroll(Long studentId, Long courseId, Long assignmentId) {
        EnrollmentRequest request = new EnrollmentRequest();
        request.setStudentId(studentId);
        request.setCourseId(courseId);
        request.setAssignmentId(assignmentId);
        enrollmentService.enroll(request);
    }

    private Instructor createTestInstructor() {
        String suffix = UUID.randomUUID().toString();
        return instructorRepository.save(new Instructor(
                "TEST-" + suffix,
                "Test",
                "Instructor",
                suffix + "@example.com",
                "hashed-password",
                null));
    }

    private CourseAssignmentRequest sectionRequest(Long instructorId, String section) {
        CourseAssignmentRequest request = new CourseAssignmentRequest();
        request.setInstructorId(instructorId);
        request.setSemester("First");
        request.setAcademicYear("2026-2027");
        request.setSection(section);
        return request;
    }

    private CourseModuleRequest moduleRequest(String title, int sequenceOrder) {
        CourseModuleRequest request = new CourseModuleRequest();
        request.setModuleTitle(title);
        request.setSequenceOrder(sequenceOrder);
        return request;
    }
}
