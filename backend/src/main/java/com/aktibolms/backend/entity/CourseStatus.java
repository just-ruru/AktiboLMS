package com.aktibolms.backend.entity;

/**
 * Course lifecycle states: DRAFT is not yet available, PUBLISHED is visible for enrollment, and ARCHIVED is
 * retired.
 */
public enum CourseStatus {
    DRAFT,
    PUBLISHED,
    ARCHIVED
}
