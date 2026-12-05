package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.QuizRequest;
import com.aktibolms.backend.dto.request.QuizSubmissionRequest;
import com.aktibolms.backend.dto.response.QuizResponse;
import com.aktibolms.backend.entity.*;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@Transactional
public class QuizService {
    private final CourseModuleRepository moduleRepository;
    private final QuizRepository quizRepository;
    private final QuizAttemptRepository attemptRepository;
    private final StudentRepository studentRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public QuizService(CourseModuleRepository moduleRepository,
                       QuizRepository quizRepository,
                       QuizAttemptRepository attemptRepository,
                       StudentRepository studentRepository) {
        this.moduleRepository = moduleRepository;
        this.quizRepository = quizRepository;
        this.attemptRepository = attemptRepository;
        this.studentRepository = studentRepository;
    }

    public QuizResponse create(Long courseId, Long moduleId, QuizRequest request) {
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        validateJson(request.getQuestionsJson());
        Quiz quiz = new Quiz();
        quiz.setModule(module);
        quiz.setTitle(request.getTitle());
        quiz.setQuestionsJson(request.getQuestionsJson());
        quiz.setPassingScore(request.getPassingScore());
        quiz.setPublished(request.isPublished());
        return new QuizResponse(quizRepository.save(quiz));
    }

    public QuizResponse update(Long courseId, Long moduleId, Long quizId, QuizRequest request) {
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        Quiz quiz = quizRepository.findById(quizId)
                .filter(value -> value.getModule().getId().equals(moduleId))
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));
        validateJson(request.getQuestionsJson());
        quiz.setModule(module);
        quiz.setTitle(request.getTitle());
        quiz.setQuestionsJson(request.getQuestionsJson());
        quiz.setPassingScore(request.getPassingScore());
        quiz.setPublished(request.isPublished());
        return new QuizResponse(quizRepository.save(quiz));
    }

    @Transactional(readOnly = true)
    public List<QuizResponse> list(Long courseId, Long moduleId) {
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        ensurePublished(module);
        return quizRepository.findByModuleIdAndPublishedTrueOrderByCreatedAtAsc(moduleId)
                .stream().map(QuizResponse::new).toList();
    }

    @Transactional(readOnly = true)
    public List<QuizResponse> listForManagement(Long courseId, Long moduleId) {
        moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        return quizRepository.findByModuleIdOrderByCreatedAtAsc(moduleId)
                .stream().map(QuizResponse::new).toList();
    }

    @Transactional(readOnly = true)
    public QuizResponse get(Long quizId) {
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));
        ensurePublished(quiz.getModule());
        if (!quiz.isPublished()) {
            throw new ResourceNotFoundException("Published quiz not found with id: " + quizId);
        }
        return new QuizResponse(quiz);
    }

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

        try {
            JsonNode questions = objectMapper.readTree(quiz.getQuestionsJson());
            JsonNode answers = objectMapper.readTree(request.getAnswersJson());
            int total = questions.isArray() ? questions.size() : 0;
            int score = 0;
            if (answers.isArray()) {
                for (int i = 0; i < total; i++) {
                    JsonNode question = questions.get(i);
                    JsonNode answer = answers.get(i);
                    if (answer != null && question.has("correctIndex")
                            && answer.isInt() && answer.asInt() == question.get("correctIndex").asInt()) {
                        score++;
                    }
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
            return Map.of(
                    "attemptId", saved.getId(),
                    "score", score,
                    "totalQuestions", total,
                    "passed", saved.isPassed()
            );
        } catch (IllegalArgumentException ex) {
            throw ex;
        } catch (Exception ex) {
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
        } catch (Exception ex) {
            throw new IllegalArgumentException("questionsJson must be valid JSON");
        }
    }

    private void ensurePublished(CourseModule module) {
        if (!module.isPublished() || module.getCourse().getStatus() != CourseStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Published module not found");
        }
    }
}
