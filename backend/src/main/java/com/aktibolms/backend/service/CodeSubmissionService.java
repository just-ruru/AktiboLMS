package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.CodeSubmissionRequest;
import com.aktibolms.backend.dto.response.CodeSubmissionResponse;
import com.aktibolms.backend.entity.*;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Application service for code submission use cases, coordinating persistence and domain rules.
 */
@Service
@Transactional
public class CodeSubmissionService {
    private final CodeSubmissionRepository submissionRepository;
    private final StudentRepository studentRepository;
    private final CourseModuleRepository moduleRepository;
    private final LessonContentBlockRepository blockRepository;
    private final LessonAccessService lessonAccessService;
    private final LessonProgressService lessonProgressService;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newHttpClient();
    private static final String WANDBOX_URL = "https://wandbox.org/api/compile.json";

    // Wandbox compiler names (from /api/list.json)
    private static final Map<String, String> WANDBOX_COMPILERS = Map.of(
            "javascript", "nodejs-20.17.0",
            "python", "cpython-3.12.16",
            "java", "openjdk-jdk-21+35",
            "cpp", "gcc-13.2.0"
    );

    public CodeSubmissionService(CodeSubmissionRepository submissionRepository,
                                 StudentRepository studentRepository,
                                 CourseModuleRepository moduleRepository,
                                 LessonContentBlockRepository blockRepository,
                                 LessonAccessService lessonAccessService,
                                 LessonProgressService lessonProgressService) {
        this.submissionRepository = submissionRepository;
        this.studentRepository = studentRepository;
        this.moduleRepository = moduleRepository;
        this.blockRepository = blockRepository;
        this.lessonAccessService = lessonAccessService;
        this.lessonProgressService = lessonProgressService;
    }

    /**
     * Records the student's code submission for the specified course module.
     */
    public CodeSubmissionResponse submit(Long courseId, Long moduleId,
                                         CodeSubmissionRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .filter(Student::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active student not found"));
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
        LessonContentBlock activityBlock = null;
        if (request.getActivityBlockId() != null) {
            activityBlock = blockRepository.findByIdAndModuleId(request.getActivityBlockId(), moduleId)
                    .filter(block -> block.getBlockType() == ContentBlockType.CODE && block.isPublished())
                    .orElseThrow(() -> new ResourceNotFoundException("Published code activity not found"));
            if (activityBlock.getLesson() != null) {
                lessonAccessService.ensureAccess(activityBlock.getLesson(), student.getId());
            }
        }

        CodeSubmission submission = new CodeSubmission();
        submission.setStudent(student);
        submission.setModule(module);
        submission.setActivityBlock(activityBlock);
        submission.setLanguage(normalizeLanguage(request.getLanguage()));
        submission.setSourceCode(request.getSourceCode());

        try {
            String compiler = WANDBOX_COMPILERS.getOrDefault(submission.getLanguage(), "nodejs-20.17.0");
            String code = prepareCodeForCompiler(submission.getLanguage(), request.getSourceCode());
            String stdin = request.getStdin() == null ? "" : request.getStdin();

            String payload = objectMapper.writeValueAsString(Map.of(
                    "compiler", compiler,
                    "code", code,
                    "stdin", stdin
            ));

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(WANDBOX_URL))
                    .timeout(Duration.ofSeconds(20))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();
            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                submission.setStatus(CodeSubmissionStatus.FAILED);
                submission.setStderr("Code runner returned HTTP " + response.statusCode());
            } else {
                JsonNode result = objectMapper.readTree(response.body());
                int status = result.has("status") ? result.get("status").asInt() : 1;
                submission.setStdout(asText(result.get("program_output")));
                submission.setStderr(asText(result.get("program_error")));
                // Wandbox: status 0 = success, non-zero = compilation/runtime error
                submission.setExitCode(status);
                submission.setStatus(status == 0
                        ? CodeSubmissionStatus.COMPLETED
                        : CodeSubmissionStatus.FAILED);
                if (status != 0) {
                    String compilerError = asText(result.get("compiler_error"));
                    String compilerMessage = asText(result.get("compiler_message"));
                    if (!compilerError.isBlank()) submission.setStderr(compilerError);
                    else if (!compilerMessage.isBlank()) submission.setStderr(compilerMessage);
                }
            }
        } catch (Exception ex) {
            submission.setStatus(CodeSubmissionStatus.FAILED);
            submission.setStderr("Code runner unavailable: " + ex.getMessage());
        }

        boolean passed = evaluatePassed(submission, activityBlock);
        submission.setPassed(passed);

        CodeSubmission saved = submissionRepository.save(submission);
        if (saved.getStatus() == CodeSubmissionStatus.COMPLETED && passed && activityBlock != null
                && activityBlock.getLesson() != null) {
            lessonProgressService.completeSuccessfulCodeActivity(student, activityBlock);
        }
        return new CodeSubmissionResponse(saved);
    }

    /**
     * Lists code submissions belonging to the specified student.
     */
    @Transactional(readOnly = true)
    public List<CodeSubmissionResponse> getStudentSubmissions(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found");
        }
        return submissionRepository.findByStudentIdOrderBySubmittedAtDesc(studentId)
                .stream().map(CodeSubmissionResponse::new).toList();
    }

    private String normalizeLanguage(String language) {
        return language.trim().toLowerCase()
                .replace("c++", "cpp")
                .replace("c#", "csharp")
                .replace("nodejs", "javascript");
    }

    private String prepareCodeForCompiler(String language, String code) {
        if ("java".equals(language)) {
            // Wandbox Java requires non-public class named "Main"
            return code.replaceAll("(?m)^\\s*public\\s+class\\s+(\\w+)", "class $1")
                    .replaceAll("(?m)^\\s*class\\s+(\\w+)\\s*\\{", "class Main {");
        }
        return code;
    }

    static boolean isSuccessfulExecution(Integer exitCode) {
        return exitCode != null && exitCode == 0;
    }

    private boolean evaluatePassed(CodeSubmission submission, LessonContentBlock activityBlock) {
        if (!isSuccessfulExecution(submission.getExitCode())) {
            return false;
        }
        String expected = activityBlock == null ? null : activityBlock.getExpectedOutput();
        if (expected == null || expected.isBlank()) {
            return true;
        }
        String actual = submission.getStdout() == null ? "" : submission.getStdout();
        return actual.trim().equals(expected.trim());
    }

    private String asText(JsonNode node) {
        return node == null || node.isNull() ? "" : node.asText();
    }
}