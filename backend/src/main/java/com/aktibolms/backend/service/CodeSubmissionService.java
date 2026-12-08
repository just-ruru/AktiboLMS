package com.aktibolms.backend.service;

import com.aktibolms.backend.dto.request.CodeSubmissionRequest;
import com.aktibolms.backend.dto.response.CodeSubmissionResponse;
import com.aktibolms.backend.entity.*;
import com.aktibolms.backend.exception.ResourceNotFoundException;
import com.aktibolms.backend.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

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
    private final String pistonUrl;

    public CodeSubmissionService(CodeSubmissionRepository submissionRepository,
                                 StudentRepository studentRepository,
                                 CourseModuleRepository moduleRepository,
                                 LessonContentBlockRepository blockRepository,
                                 LessonAccessService lessonAccessService,
                                 LessonProgressService lessonProgressService,
                                 @Value("${app.code-runner.url:https://emkc.org/api/v2/piston}") String pistonUrl) {
        this.submissionRepository = submissionRepository;
        this.studentRepository = studentRepository;
        this.moduleRepository = moduleRepository;
        this.blockRepository = blockRepository;
        this.lessonAccessService = lessonAccessService;
        this.lessonProgressService = lessonProgressService;
        this.pistonUrl = pistonUrl.replaceAll("/+$", "");
    }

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
            ObjectNode payload = objectMapper.createObjectNode();
            payload.put("language", submission.getLanguage());
            payload.put("version", "*");
            ArrayNode files = payload.putArray("files");
            ObjectNode file = files.addObject();
            file.put("name", filenameFor(submission.getLanguage()));
            file.put("content", request.getSourceCode());
            payload.put("stdin", request.getStdin() == null ? "" : request.getStdin());

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(pistonUrl + "/execute"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload.toString()))
                    .build();
            HttpResponse<String> response = HttpClient.newHttpClient()
                    .send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                submission.setStatus(CodeSubmissionStatus.FAILED);
                submission.setStderr("Code runner returned HTTP " + response.statusCode());
            } else {
                JsonNode result = objectMapper.readTree(response.body());
                JsonNode run = result.get("run");
                if (run != null) {
                    submission.setStdout(asText(run.get("stdout")));
                    submission.setStderr(asText(run.get("stderr")));
                    submission.setExitCode(run.has("code") && run.get("code").isInt()
                            ? run.get("code").asInt() : null);
                    submission.setStatus(isSuccessfulExecution(submission.getExitCode())
                            ? CodeSubmissionStatus.COMPLETED
                            : CodeSubmissionStatus.FAILED);
                } else if (result.has("message")) {
                    submission.setStatus(CodeSubmissionStatus.FAILED);
                    submission.setStderr(result.get("message").asText());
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

    private String filenameFor(String language) {
        return Map.of(
                "javascript", "main.js",
                "python", "main.py",
                "java", "Main.java",
                "cpp", "main.cpp",
                "csharp", "Main.cs",
                "c", "main.c"
        ).getOrDefault(language, "main.txt");
    }

    private String asText(JsonNode node) {
        return node == null || node.isNull() ? "" : node.asText();
    }
}
