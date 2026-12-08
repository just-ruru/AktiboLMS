# AktiboLMS - Full Project Audit Report

**Date**: 2026-12-08  
**Auditor**: Claude Code  
**Status**: Core flows functional, placeholder implementations need backend support

---

## Executive Summary

The project is **functional for core user flows** (enroll → modules → lessons → code/quiz activities → progress tracking) but has **placeholder implementations** for activity history, quiz results, and classmates that require backend endpoints to be fully functional.

All 5 user-reported critical issues have been **fixed and verified**:
1. ✅ Code Runner - Switched from Piston to Wandbox API (JS/Python/Java/C++ all working)
2. ✅ Course Enroll UX - Header button fixed, enrolled state detection, "ENROLLING..." width shift fixed
3. ✅ StudentProgress Tabs - Functional tab switching with activeTab state
4. ✅ Continue Learning - Navigates to first incomplete module/lesson
5. ✅ Breadcrumbs - Added to StudentModules, StudentInteractiveLesson, StudentProgress

Backend: 59/0 tests passing, frontend builds clean.

---

## Detailed Audit by Area

### 1. StudentProgress.jsx - Activity/Quizzes Tabs (HIGH PRIORITY)

**Current State**: 
- Overview tab: Working (shows module completion stats, recent activity from progress records)
- Activity History tab: **Placeholder** - only shows completed modules from progress records, no actual activity history
- Quiz Results tab: **Placeholder** - shows "Quiz data requires additional backend endpoints"

**Missing Backend Endpoints**:
| Feature | Required Endpoint | Status |
|---------|------------------|--------|
| Code activity history | `GET /api/students/{studentId}/submissions` | ✅ **EXISTS** in CodeSubmissionController |
| Quiz attempt history | `GET /api/students/{studentId}/quiz-attempts` | ❌ **MISSING** |
| Block completion history | `GET /api/students/{studentId}/activity-progress` | ❌ **MISSING** |

**Frontend Integration Needed**: 
- Activity tab should call `backend.getStudentSubmissions()` (already exists in backendAdapter)
- Need new `backend.getQuizAttempts(studentId)` and `backend.getActivityProgress(studentId)` methods
- QuizResults tab needs quiz attempt data with scores, passed status, question-level results

---

### 2. StudentModules.jsx - Classmates List (HIGH PRIORITY)

**Current State**: Shows "Classmates list requires additional backend endpoint" at line 182

**Missing Backend Endpoint**:
- `GET /api/courses/{courseId}/enrollments` - Currently **INSTRUCTOR-only** (`@PreAuthorize("hasRole('INSTRUCTOR')")`)

**Fix Required**: Modify EnrollmentController line 38 to allow enrolled students:
```java
@PreAuthorize("(hasRole('STUDENT') and @apiAccess.isEnrolledInCourse(#courseId)) or hasRole('INSTRUCTOR')")
```

**New Service Method Needed**: `EnrollmentService.isStudentEnrolledInCourse(studentId, courseId)` or similar access check.

---

### 3. StudentCourses.jsx - Enrolled State Sync (MEDIUM PRIORITY)

**Current State**: 
- Has `enrolledCourseIds` state loaded from `getMyEnrollments()`
- Shows "CONTINUE LEARNING" for enrolled courses, "OPEN COURSE" for others
- Enroll page also loads `enrolledCourseIds` separately

**Issue**: No real-time sync between pages. If student enrolls on Enroll page, StudentCourses doesn't update until refresh.

**Fix Options**:
1. **Shared state**: Use React Context or URL state to share enrollment data
2. **Event-based**: Dispatch custom event on enrollment, listen in StudentCourses
3. **Acceptable for prototype**: Current behavior works, just requires page refresh

---

### 4. CodeActivity.jsx - Activity Block ID Wiring (MEDIUM PRIORITY)

**Current State**: 
- CodeActivity receives `block.id` as prop
- Passes it to `backend.submitCode(..., block.id)` as `activityBlockId`
- Backend uses it to link submission to activity block for progress tracking

**Verification Needed**: Confirm `block.id` is correctly passed from StudentInteractiveLesson:
- Line 371-379: `<CodeActivity block={activity} ... />` where `activity` comes from `orderedActivities`
- `orderedActivities` includes blocks from `blocks` state (line 29)
- `blocks` loaded from `backend.getLessonContentBlocks()` which returns `LessonContentBlock` entities with `id`

**Status**: ✅ Appears correctly wired, but should verify in integration test.

---

### 5. Instructor Pages - Not Audited (MEDIUM PRIORITY)

**Pages to Audit**:
- InstructorDashboard
- InstructorCourseManagement
- InstructorModuleManagement
- InstructorLessonManagement
- InstructorQuizManagement
- InstructorStudentProgress

**Likely Issues** (based on student page patterns):
- Missing breadcrumbs
- Loading states without skeletons
- No error boundaries
- Placeholder implementations

---

## Architectural & Technical Debt

### N+1 Query Issues (Partially Fixed)
| Service | Location | Status |
|---------|----------|--------|
| LessonProgressService | Lines 186, 196 (completedBlockIds, passedQuizIds) | Batch `In` queries added per memory |
| LessonAccessService | Module/lesson sequence checks | Batch `In` queries added per memory |
| ProgressService.getCourseAnalytics | Loads ALL progress for ALL students | ⚠️ Could be heavy for large courses |
| QuizService.submit | Parses full JSON for every submission | Consider cached parsing |

### EntityGraph Fetch-Joins
- ✅ Added `@EntityGraph` on 7 repositories' list methods (Phase A complete per memory)

### External Dependencies
| Dependency | Risk | Mitigation |
|------------|------|------------|
| Wandbox API | Free, no SLA, rate limits unknown | Self-hosted Piston/Judge0 for production |
| JWT Secret | Generated at startup - sessions invalid on restart | Configure persistent secret for production |
| CORS | Hardcoded to localhost:5173 | Make configurable via env var |

### Missing API Versioning
- All endpoints under `/api/` without version prefix
- Recommendation: Add `/api/v1/` prefix for future compatibility

---

## Testing Gaps

| Area | Current Coverage | Gap |
|------|-----------------|-----|
| Backend unit tests | 59 tests passing | Good |
| Frontend unit tests | None | Need Vitest/Jest setup |
| Code submission flow | Manual only | Integration test needed |
| Enrollment code validation | Manual only | Integration test needed |
| Sequential module/lesson enforcement | Manual only | Integration test needed |
| E2E tests | Playwright configured | Need test scenarios |

---

## Priority Fix List

### HIGH (Blockers for Full Functionality)

1. **Implement Quiz Attempt History Endpoint**
   - Add `QuizAttemptController.getStudentAttempts(studentId)` 
   - Add `QuizService.getStudentAttempts(studentId)` returning attempt history with scores
   - Add `backend.getQuizAttempts(studentId)` to backendAdapter
   - Wire into StudentProgress Quiz Results tab

2. **Implement Activity Progress History Endpoint**
   - Add `LessonProgressController.getStudentActivityProgress(studentId)` or similar
   - Return completed blocks with timestamps, code submissions with results
   - Add `backend.getActivityProgress(studentId)` to backendAdapter
   - Wire into StudentProgress Activity History tab

3. **Expose Course Enrollments to Students**
   - Modify `EnrollmentController.getCourseEnrollments` @PreAuthorize to allow enrolled students
   - Add `@apiAccess.isEnrolledInCourse` check or similar
   - Wire into StudentModules classmates list

### MEDIUM (UX Polish)

4. **Add Error Boundaries** - Wrap page components for graceful error handling
5. **Add Skeleton Loaders** - Replace "Loading..." text with skeleton UI
6. **Audit Instructor Pages** - Apply same UX standards (breadcrumbs, loading states, empty states)
7. **StudentCourses Real-time Sync** - Add event-based enrollment updates
8. **Course Switcher UX** - Show course titles, not just codes (StudentModules line 229)

### LOW (Technical Debt)

9. **API Versioning** - Add `/api/v1/` prefix
10. **Self-hosted Code Runner** - For production reliability
11. **Persistent JWT Secret** - Configure via env var
12. **Configurable CORS** - Via environment variable
13. **Frontend Unit Tests** - Add Vitest setup

---

## Verification Checklist

- [x] Backend compiles (`mvn compile`)
- [x] Backend tests pass (`mvn test` → 59/0)
- [x] Frontend builds (`npm run build`)
- [x] Frontend lints (`npm run lint`)
- [x] Code runner: JavaScript ✅
- [x] Code runner: Python ✅
- [x] Code runner: Java ✅
- [x] Code runner: C++ ✅
- [x] Enrollment flow works end-to-end
- [x] Module/lesson navigation works
- [x] Code activity submission works
- [x] Quiz submission works
- [x] Progress tracking works
- [ ] Activity history tab functional
- [ ] Quiz results tab functional
- [ ] Classmates list functional
- [ ] Instructor pages audited

---

## Conclusion

The prototype is **ready for core demo flows** but needs the three HIGH priority backend endpoints to make Activity History, Quiz Results, and Classmates fully functional. The instructor pages should also be audited before any instructor-facing demo.

**Estimated effort for HIGH priority fixes**: 2-4 hours (backend endpoints + frontend wiring)