package com.aktibolms.backend.controller;

import com.aktibolms.backend.service.LessonContentBlockService;
import com.aktibolms.backend.security.ApiAccess;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests for lesson content block controller, covering its externally observable behavior.
 */
class LessonContentBlockControllerTest {

    private MockMvc mockMvc;
    private LessonContentBlockService service;
    private ApiAccess apiAccess;

    @BeforeEach
    void setUp() {
        service = mock(LessonContentBlockService.class);
        apiAccess = mock(ApiAccess.class);
        when(apiAccess.currentUserId()).thenReturn(14L);
        mockMvc = MockMvcBuilders.standaloneSetup(new LessonContentBlockController(service, apiAccess)).build();
    }

    /**
     * Verifies lesson content routes are mapped outside the legacy blocks path.
     */
    @Test
    void lessonContentRoutesAreMappedOutsideTheLegacyBlocksPath() throws Exception {
        when(service.listPublishedForLesson(8L, 3L, 5L, 14L)).thenReturn(java.util.List.of());
        when(service.listForLessonManagement(8L, 3L, 5L)).thenReturn(java.util.List.of());
        when(service.listPublished(8L, 3L, 14L)).thenReturn(java.util.List.of());

        mockMvc.perform(get("/api/courses/8/modules/3/lessons/5/blocks")
                        .param("studentId", "14"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/courses/8/modules/3/lessons/5/blocks/manage"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/courses/8/modules/3/blocks"))
                .andExpect(status().isOk());

        verify(service).listPublishedForLesson(8L, 3L, 5L, 14L);
        verify(service).listForLessonManagement(8L, 3L, 5L);
        verify(service).listPublished(8L, 3L, 14L);
    }
}
