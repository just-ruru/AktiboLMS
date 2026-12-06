package com.aktibolms.backend.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CodeSubmissionServiceTest {

    @Test
    void onlyZeroExitCodeCountsAsSuccessfulCodeExecution() {
        assertThat(CodeSubmissionService.isSuccessfulExecution(0)).isTrue();
        assertThat(CodeSubmissionService.isSuccessfulExecution(1)).isFalse();
        assertThat(CodeSubmissionService.isSuccessfulExecution(null)).isFalse();
    }
}
