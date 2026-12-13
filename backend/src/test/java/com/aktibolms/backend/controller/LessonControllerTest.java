package com.aktibolms.backend.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.aktibolms.backend.dto.request.LessonRequest;
import com.aktibolms.backend.dto.response.LessonResponse;
import com.aktibolms.backend.entity.CourseModule;
import com.aktibolms.backend.entity.Lesson;
import com.aktibolms.backend.service.LessonService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

/**
 * Tests for lesson controller, covering its externally observable behavior.
 */
class LessonControllerTest {
    private MockMvc mockMvc;
    private LessonService lessonService;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        lessonService = mock(LessonService.class);
        LessonController controller = new LessonController(lessonService);
        objectMapper = new ObjectMapper();
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setMessageConverters(new MappingJackson2HttpMessageConverter(objectMapper))
                .build();
    }

    /**
     * Verifies create lesson returns created response.
     */
    @Test
    void createLessonReturnsCreatedResponse() throws Exception {
        when(lessonService.create(eq(8L), eq(3L), any(LessonRequest.class)))
                .thenReturn(lessonResponse());

        mockMvc.perform(post("/api/courses/8/modules/3/lessons")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Introduction",
                                  "description": "First lesson",
                                  "sequenceOrder": 1,
                                  "published": true
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Introduction"))
                .andExpect(jsonPath("$.sequenceOrder").value(1))
                .andExpect(jsonPath("$.published").value(true))
                .andExpect(jsonPath("$.locked").doesNotExist())
                .andExpect(jsonPath("$.accessOverride").doesNotExist());
    }

    /**
     * Verifies lesson read update and delete routes are wired.
     */
    @Test
    void lessonReadUpdateAndDeleteRoutesAreWired() throws Exception {
        LessonResponse response = lessonResponse();
        when(lessonService.listPublished(8L, 3L, 14L)).thenReturn(List.of(response));
        when(lessonService.listForManagement(8L, 3L)).thenReturn(List.of(response));
        when(lessonService.getPublished(8L, 3L, 5L, 14L)).thenReturn(response);
        when(lessonService.update(eq(8L), eq(3L), eq(5L), any(LessonRequest.class))).thenReturn(response);
        doNothing().when(lessonService).delete(8L, 3L, 5L);

        mockMvc.perform(get("/api/courses/8/modules/3/lessons").param("studentId", "14"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(5))
                .andExpect(jsonPath("$[0].locked").doesNotExist())
                .andExpect(jsonPath("$[0].accessOverride").doesNotExist());
        mockMvc.perform(get("/api/courses/8/modules/3/lessons/manage"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].published").value(true));
        mockMvc.perform(get("/api/courses/8/modules/3/lessons/5").param("studentId", "14"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(5));
        mockMvc.perform(put("/api/courses/8/modules/3/lessons/5")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Introduction",
                                  "sequenceOrder": 1,
                                  "published": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.locked").doesNotExist())
                .andExpect(jsonPath("$.accessOverride").doesNotExist());
        mockMvc.perform(delete("/api/courses/8/modules/3/lessons/5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("5"));

        verify(lessonService).delete(8L, 3L, 5L);
    }

    private LessonResponse lessonResponse() {
        CourseModule module = new CourseModule();
        module.setId(3L);
        Lesson lesson = new Lesson();
        ReflectionTestUtils.setField(lesson, "id", 5L);
        lesson.setModule(module);
        lesson.setTitle("Introduction");
        lesson.setSequenceOrder(1);
        lesson.setPublished(true);
        return new LessonResponse(lesson);
    }
}
