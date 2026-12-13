package com.aktibolms.backend.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests for api security config, covering its externally observable behavior.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiSecurityConfigTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    /**
     * Verifies course and module endpoints reject anonymous requests.
     */
    @Test
    void courseAndModuleEndpointsRejectAnonymousRequests() throws Exception {
        mockMvc.perform(get("/api/courses"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/courses/1/modules"))
                .andExpect(status().isUnauthorized());
    }

    /**
     * Verifies invalid bearer token does not grant access.
     */
    @Test
    void invalidBearerTokenDoesNotGrantAccess() throws Exception {
        mockMvc.perform(get("/api/courses")
                        .header("Authorization", "Bearer invalid-token"))
                .andExpect(status().isUnauthorized());
    }

    /**
     * Verifies unsupported token role does not grant access.
     */
    @Test
    void unsupportedTokenRoleDoesNotGrantAccess() throws Exception {
        String token = jwtService.generateToken("admin@example.com", "ADMIN", 42L);

        mockMvc.perform(get("/api/courses")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    /**
     * Verifies valid bearer token can read courses but student cannot access instructor analytics.
     */
    @Test
    void validBearerTokenCanReadCoursesButStudentCannotAccessInstructorAnalytics() throws Exception {
        String token = jwtService.generateToken("student@example.com", "STUDENT", 42L);

        mockMvc.perform(get("/api/courses")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/courses/1/analytics")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    /**
     * Verifies login remains public.
     */
    @Test
    void loginRemainsPublic() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    /**
     * Verifies password change requires authentication.
     */
    @Test
    void passwordChangeRequiresAuthentication() throws Exception {
        mockMvc.perform(post("/api/auth/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized());
    }
}
