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
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final String pistonUrl;

    public CodeSubmissionService(CodeSubmissionRepository submissionRepository,
                                 StudentRepository studentRepository,
                                 CourseModuleRepository moduleRepository,
                                 @Value("${app.code-runner.url:https://emkc.org/api/v2/piston}") String pistonUrl) {
        this.submissionRepository = submissionRepository;
        this.studentRepository = studentRepository;
        this.moduleRepository = moduleRepository;
        this.pistonUrl = pistonUrl.replaceAll("/+$", "");
    }

    public CodeSubmissionResponse submit(Long courseId, Long moduleId,
                                         CodeSubmissionRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .filter(Student::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active student not found"));
        CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found"));

        CodeSubmission submission = new CodeSubmission();
        submission.setStudent(student);
        submission.setModule(module);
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
                    submission.setStatus("".equals(submission.getStderr()) ||
                            submission.getExitCode() != null && submission.getExitCode() == 0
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

        return new CodeSubmissionResponse(submissionRepository.save(submission));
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
