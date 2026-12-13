package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.QuizRequest;
import com.aktibolms.backend.dto.request.QuizSubmissionRequest;
import com.aktibolms.backend.dto.response.QuizAttemptResponse;
import com.aktibolms.backend.dto.response.QuizResponse;
import com.aktibolms.backend.entity.*;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.*;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Application service for quiz use cases, coordinating persistence and domain rules.
 */
@Service
@Transactional
public class QuizService {
    private final CourseModuleRepository moduleRepository;
    private final QuizRepository quizRepository;
    private final LessonContentBlockRepository blockRepository;
    private final LessonRepository lessonRepository;
    private final QuizAttemptRepository attemptRepository;
    private final StudentRepository studentRepository;
    private final LessonAccessService lessonAccessService;
    private final LessonProgressService lessonProgressService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public QuizService(CourseModuleRepository moduleRepository,
                       QuizRepository quizRepository,
                       LessonContentBlockRepository blockRepository,
                       LessonRepository lessonRepository,
                       QuizAttemptRepository attemptRepository,
                       StudentRepository studentRepository,
                       LessonAccessService lessonAccessService,
                       LessonProgressService lessonProgressService) {
        this.moduleRepository = moduleRepository;
        this.quizRepository = quizRepository;
        this.blockRepository = blockRepository;
        this.lessonRepository = lessonRepository;
        this.attemptRepository = attemptRepository;
        this.studentRepository = studentRepository;
        this.lessonAccessService = lessonAccessService;
        this.lessonProgressService = lessonProgressService;
    }

    /**
     * Creates a quiz in the specified course module.
     */
    public QuizResponse create(Long courseId, Long moduleId, QuizRequest request) {
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        validateJson(request.getQuestionsJson());
        Lesson lesson = findRequestedLesson(moduleId, request.getLessonId());
        Integer sequenceOrder = request.getSequenceOrder() == null
                ? nextSequenceOrder(moduleId, lesson == null ? null : lesson.getId())
                : request.getSequenceOrder();
        ensureSequenceAvailable(moduleId, lesson == null ? null : lesson.getId(), sequenceOrder, null);
        Quiz quiz = new Quiz();
        quiz.setModule(module);
        quiz.setLesson(lesson);
        quiz.setTitle(request.getTitle());
        quiz.setQuestionsJson(request.getQuestionsJson());
        quiz.setPassingScore(request.getPassingScore());
        quiz.setSequenceOrder(sequenceOrder);
        quiz.setPublished(request.isPublished());
        return new QuizResponse(quizRepository.save(quiz));
    }

    /**
     * Updates the specified quiz in the module.
     */
    public QuizResponse update(Long courseId, Long moduleId, Long quizId, QuizRequest request) {
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        Quiz quiz = quizRepository.findById(quizId)
                .filter(value -> value.getModule().getId().equals(moduleId))
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));
        validateJson(request.getQuestionsJson());
        Long lessonId = request.getLessonId() != null
                ? request.getLessonId()
                : quiz.getLesson() == null ? null : quiz.getLesson().getId();
        Integer sequenceOrder = request.getSequenceOrder() == null
                ? (quiz.getSequenceOrder() == null ? nextSequenceOrder(moduleId, lessonId) : quiz.getSequenceOrder())
                : request.getSequenceOrder();
        ensureSequenceAvailable(moduleId, lessonId, sequenceOrder, quizId);
        quiz.setModule(module);
        if (request.getLessonId() != null) {
            quiz.setLesson(findRequestedLesson(moduleId, request.getLessonId()));
        }
        quiz.setTitle(request.getTitle());
        quiz.setQuestionsJson(request.getQuestionsJson());
        quiz.setPassingScore(request.getPassingScore());
        quiz.setSequenceOrder(sequenceOrder);
        quiz.setPublished(request.isPublished());
        return new QuizResponse(quizRepository.save(quiz));
    }

    /**
     * Removes the specified quiz from the module.
     */
    public void delete(Long courseId, Long moduleId, Long quizId) {
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        Quiz quiz = quizRepository.findById(quizId)
                .filter(value -> value.getModule().getId().equals(moduleId))
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));
        attemptRepository.deleteByQuizId(quizId);
        quizRepository.delete(quiz);
    }

    /**
     * Lists quizzes in the specified module.
     */
    @Transactional(readOnly = true)
    public List<QuizResponse> list(Long courseId, Long moduleId) {
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        ensurePublished(module);
        return quizRepository.findByModuleIdAndLessonIsNullAndPublishedTrueOrderBySequenceOrderAsc(moduleId)
                .stream().map(this::toStudentResponse).toList();
    }

    /**
     * Lists quizzes in the specified module.
     */
    @Transactional(readOnly = true)
    public List<QuizResponse> list(Long courseId, Long moduleId, Long studentId) {
        lessonAccessService.ensureModuleAccess(courseId, moduleId, studentId);
        return list(courseId, moduleId);
    }

    /**
     * Lists quizzes in the module for instructor management.
     */
    @Transactional(readOnly = true)
    public List<QuizResponse> listForManagement(Long courseId, Long moduleId) {
        moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        return quizRepository.findByModuleIdOrderByCreatedAtAsc(moduleId)
                .stream().map(QuizResponse::new).toList();
    }

    /**
     * Lists published quizzes for the specified lesson.
     */
    @Transactional(readOnly = true)
    public List<QuizResponse> listPublishedForLesson(
            Long courseId, Long moduleId, Long lessonId, Long studentId) {
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        ensurePublished(module);
        Lesson lesson = findLesson(moduleId, lessonId);
        ensureLessonPublished(lesson);
        lessonAccessService.ensureAccess(lesson, studentId);
        return quizRepository.findByLessonIdAndPublishedTrueOrderBySequenceOrderAsc(lessonId)
                .stream().map(this::toStudentResponse).toList();
    }

    /**
     * Lists quizzes for instructor management of the lesson.
     */
    @Transactional(readOnly = true)
    public List<QuizResponse> listForLessonManagement(Long courseId, Long moduleId, Long lessonId) {
        moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        findLesson(moduleId, lessonId);
        return quizRepository.findByLessonIdOrderBySequenceOrderAsc(lessonId)
                .stream().map(QuizResponse::new).toList();
    }

    /**
     * Returns the specified quiz.
     */
    @Transactional(readOnly = true)
    public QuizResponse get(Long quizId) {
        return get(quizId, null);
    }

    /**
     * Returns the specified quiz.
     */
    public QuizResponse get(Long quizId, Long studentId) {
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));
        ensurePublished(quiz.getModule());
        if (!quiz.isPublished()) {
            throw new ResourceNotFoundException("Published quiz not found with id: " + quizId);
        }
        if (studentId != null) {
            lessonAccessService.ensureModuleAccess(
                    quiz.getModule().getCourse().getId(), quiz.getModule().getId(), studentId);
        }
        if (quiz.getLesson() != null) {
            if (studentId == null) {
                throw new ResourceNotFoundException("Published quiz not found with id: " + quizId);
            }
            lessonAccessService.ensureAccess(quiz.getLesson(), studentId);
        }
        return toStudentResponse(quiz);
    }

    /**
     * Evaluates and records the student's quiz attempt.
     */
    public Map<String, Object> submit(Long quizId, QuizSubmissionRequest request) {
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));
        ensurePublished(quiz.getModule());
        if (!quiz.isPublished()) {
            throw new ResourceNotFoundException("Published quiz not found with id: " + quizId);
        }
        Student student = studentRepository.findById(request.getStudentId())
                .filter(Student::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active student not found"));
        lessonAccessService.ensureModuleAccess(
                quiz.getModule().getCourse().getId(), quiz.getModule().getId(), student.getId());
        if (quiz.getLesson() != null) {
            lessonAccessService.ensureAccess(quiz.getLesson(), student.getId());
        }

        try {
            JsonNode questions = objectMapper.readTree(quiz.getQuestionsJson());
            JsonNode answers = objectMapper.readTree(request.getAnswersJson());
            int total = questions.isArray() ? questions.size() : 0;
            int score = 0;
            List<Boolean> questionResults = new ArrayList<>(total);
            JsonNode answerSet = answers.isArray() ? answers : null;
            for (int i = 0; i < total; i++) {
                JsonNode question = questions.get(i);
                JsonNode answer = answerSet == null ? null : answerSet.get(i);
                boolean correct = answer != null && question.has("correctIndex")
                        && answer.isInt() && answer.asInt() == question.get("correctIndex").asInt();
                questionResults.add(correct);
                if (correct) {
                    score++;
                }
            }
            QuizAttempt attempt = new QuizAttempt();
            attempt.setQuiz(quiz);
            attempt.setStudent(student);
            attempt.setAnswersJson(request.getAnswersJson());
            attempt.setScore(score);
            attempt.setTotalQuestions(total);
            attempt.setPassed(total > 0 && score * 100 / total >= quiz.getPassingScore());
            QuizAttempt saved = attemptRepository.save(attempt);
            if (saved.isPassed() && quiz.getLesson() != null) {
                lessonProgressService.refreshLessonProgress(quiz.getLesson(), student);
            }
            return Map.of(
                    "attemptId", saved.getId(),
                    "score", score,
                    "totalQuestions", total,
                    "passed", saved.isPassed(),
                    "questionResults", questionResults
            );
        } catch (IllegalArgumentException ex) {
            throw ex;
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("Answers or quiz questions are invalid JSON");
        }
    }

    private void validateJson(String json) {
        try {
            JsonNode node = objectMapper.readTree(json);
            if (!node.isArray()) {
                throw new IllegalArgumentException("questionsJson must contain a JSON array");
            }
        } catch (IllegalArgumentException ex) {
            throw ex;
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("questionsJson must be valid JSON");
        }
    }

    private QuizResponse toStudentResponse(Quiz quiz) {
        QuizResponse response = new QuizResponse(quiz);
        try {
            JsonNode questions = objectMapper.readTree(quiz.getQuestionsJson());
            if (questions.isArray()) {
                for (JsonNode question : questions) {
                    if (question.isObject()) {
                        ((ObjectNode) question).remove("correctIndex");
                    }
                }
            }
            response.setQuestionsJson(objectMapper.writeValueAsString(questions));
            return response;
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Stored quiz questions are invalid JSON", ex);
        }
    }

    private void ensurePublished(CourseModule module) {
        if (!module.isPublished() || module.getCourse().getStatus() != CourseStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Published module not found");
        }
    }

    private Lesson findRequestedLesson(Long moduleId, Long lessonId) {
        if (lessonId == null) return null;
        return findLesson(moduleId, lessonId);
    }

    private Lesson findLesson(Long moduleId, Long lessonId) {
        return lessonRepository.findByIdAndModuleId(lessonId, moduleId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Lesson not found with id: " + lessonId + " in module: " + moduleId));
    }

    private void ensureLessonPublished(Lesson lesson) {
        if (!lesson.isPublished()) {
            throw new ResourceNotFoundException("Published lesson not found");
        }
    }

    private Integer nextSequenceOrder(Long moduleId, Long lessonId) {
        List<LessonContentBlock> blocks = lessonId == null
                ? blockRepository.findByModuleIdAndLessonIsNullOrderBySequenceOrderAsc(moduleId)
                : blockRepository.findByLessonIdOrderBySequenceOrderAsc(lessonId);
        List<Quiz> quizzes = lessonId == null
                ? quizRepository.findByModuleIdAndLessonIsNullOrderBySequenceOrderAsc(moduleId)
                : quizRepository.findByLessonIdOrderBySequenceOrderAsc(lessonId);
        int maxBlockOrder = blocks.stream()
                .map(LessonContentBlock::getSequenceOrder)
                .filter(order -> order != null)
                .mapToInt(Integer::intValue)
                .max()
                .orElse(0);
        int maxQuizOrder = quizzes.stream()
                .map(Quiz::getSequenceOrder)
                .filter(order -> order != null)
                .mapToInt(Integer::intValue)
                .max()
                .orElse(0);
        return Math.max(maxBlockOrder, maxQuizOrder) + 1;
    }

    private void ensureSequenceAvailable(
            Long moduleId, Long lessonId, Integer sequenceOrder, Long currentQuizId) {
        boolean quizSequenceExists = currentQuizId == null
                ? quizRepository.existsByModuleIdAndLessonIdAndSequenceOrder(moduleId, lessonId, sequenceOrder)
                : quizRepository.existsByModuleIdAndLessonIdAndSequenceOrderAndIdNot(
                        moduleId, lessonId, sequenceOrder, currentQuizId);
        boolean blockSequenceExists = blockRepository
                .existsByModuleIdAndLessonIdAndSequenceOrder(moduleId, lessonId, sequenceOrder);
        if (blockSequenceExists || quizSequenceExists) {
            throw new IllegalArgumentException("Activity sequence order already exists in this lesson");
        }
    }

    /**
     * Lists quiz attempts for the specified student.
     */
    @Transactional(readOnly = true)
    public List<QuizAttemptResponse> getStudentQuizAttempts(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found");
        }
        return attemptRepository.findByStudentIdOrderBySubmittedAtDesc(studentId)
                .stream().map(QuizAttemptResponse::new).toList();
    }
}
