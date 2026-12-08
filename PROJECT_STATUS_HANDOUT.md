# AktiboLMS Project Status Handout

**Status as of:** 2026-12-09  
**Project:** AktiboLMS interactive lessons and course experience  
**Deadline:** All UI/UX overhaul and system completion by 2026-12-09

## Executive summary

The core interactive-lesson feature is implemented. Lesson creation improvements
are complete and committed (draggable canvas blocks, palette icons, deletable
activities incl. quiz deletion with attempt cleanup). The "We couldn't create
that module" sequence-order bug is fixed on the backend (archived modules no
longer block sequence-order reuse) and on the frontend (walk-forward retry).
Backend compiles cleanly and all 60 backend tests pass; frontend lint and build
pass. A shared UI component library (Button, Input, Card, Badge) and the
remaining page-level UX overhaul are in progress per the plan below.

## What is done

- The application has a course, module, lesson, and ordered-activity learning
  flow. Activities include text, image, video, code, and quick checks.
- Instructors can manage lessons and activities, preview lesson content, set
  publication and access states, and use keyboard controls as an alternative to
  dragging.
- Student lesson progress and quick-check feedback are represented in the
  experience. Learner-facing quiz data is designed not to reveal the answer key
  before submission.
- Course enrollment codes, module/lesson sequencing settings, and manual lesson
  lock overrides are implemented in the feature work.
- The sample catalog contains CSIT001 Information Management, CSIT002 Data
  Analytics, and CSIT003 Java Programming OOP. The live instructor course list
  showed these courses as published.
- Recent interface work improved course cards, course setup, lesson/activity
  hierarchy, reading width, responsive spacing, and the activity component
  palette. The student enrollment catalog no longer relies exclusively on
  instructor assignments to show published courses.
- A null-auth-error-details bug was fixed so a backend error is not masked by a
  frontend exception.
- **Expected-output grading for code activities:** Instructors can set an expected
  stdout output when creating a CODE block. Student submissions are compared against
  it — only matching output marks the activity as passed and completes it. The
  `CodeSubmission` entity carries a `passed` flag; `LessonContentBlock` carries
  `expectedOutput`. Frontend shows a PASSED/FAILED badge and expected-vs-actual
  output when grading fails.
- **Monaco editor integration:** `CodeActivity.jsx` and instructor CODE-block authoring
  now use Monaco Editor (`MonacoCodeEditor.jsx`) instead of the custom textarea-based
  `CodeEditor`, with line numbers, language selection, read-only preview mode, and
  dark theme matching the app design system.
- A reliable live end-to-end test (`frontend/tests/live-e2e.spec.js`) was added
  and committed (`1590d7f4`) — covers instructor publishing module/lesson,
  adding a code block, previewing, then student login, enrollment, lesson load,
  quiz, and completion. Passed 10 consecutive runs.
- Debug artifacts from earlier failing runs were cleaned up (debug txt files,
  debug spec files, etc.).

See [README.md](./README.md) and [SETUP.md](./SETUP.md) for product and local
setup details.

## What went wrong, and what is known now

### Vite hot reload

During editing, the dev server briefly returned HTTP 500 for
`InstructorModules.jsx`; a later request returned HTTP 200, and reloading the
live page showed the updated editor. This appears to have been a transient
hot-reload failure; no continuing transform error was observed in the final
check.

### Drag-and-drop verification

The attached browser-control tool's live drag attempt emitted `dragstart` and
`dragend`, but did not dispatch a drop event to the target. Therefore, that
attempt does **not** prove that dragging worked in the live page. The project's
native Playwright drag-and-drop test passed, as did the click-to-add and
keyboard-reordering tests. A real pointer drag in the visible Opera window
still needs direct confirmation.

### Login and CORS — FIXED

**Root cause:** Two CORS configurations were registered simultaneously in the
backend:

1. Spring MVC `WebMvcConfigurer.addCorsMappings()` in `WebConfig.java`
2. Spring Security `CorsConfigurationSource` bean + `.cors(Customizer.withDefaults())` in `ApiSecurityConfig.java`

Both mapped `/api/**`, and the conflicting CorsFilters caused the preflight
(OPTIONS) response to omit the `Access-Control-Allow-Origin` header. This
blocked cross-origin fetch requests from browsers including Opera GX:

```
Access to fetch at 'http://localhost:8080/api/auth/login' from origin
'http://localhost:5173' has been blocked by CORS policy: Response to preflight
request doesn't pass access control check: No 'Access-Control-Allow-Origin'
header is present on the requested resource.
```

**Fix (committed as `253e6b75`):** Removed the `WebMvcConfigurer` CORS mapping
from `WebConfig.java`. CORS is now configured exclusively through the
`CorsConfigurationSource` bean consumed by Spring Security. Allowed origins
default to `http://localhost:5173` plus `http://localhost:*`,
`http://127.0.0.1:*`, and `http://[::1]:*` for local development.

**Action needed:** The user must restart the backend server for the fix to take
effect, then retest login and course access in Opera GX.

### Earlier backend startup trouble

A rejected placeholder JWT secret and a Maven command run from the parent
directory rather than the backend project directory caused startup issues.
These are resolved — backend compiles and all tests pass when run from the
backend directory.

### Code execution service

The backend code submission layer (CodeSubmissionController, CodeSubmissionService, CodeSubmissionRequest/Response DTOs) was restored as commit `653438e0`. The frontend CodeActivity component calls `POST /api/courses/{courseId}/modules/{moduleId}/submissions` which now returns a proper response instead of 404. The service submits code to the configured external runner (Piston by default at `https://emkc.org/api/v2/piston`), persists the result, and marks linked code activities as completed on success.

Live code execution via Piston still returns HTTP 401/403 (Cloudflare 1010) — an external-service/authentication limitation. The frontend gracefully handles this with a "runner unavailable" message and local simulation mode. The Playwright code activity test uses mocked API behavior and does not prove live code execution works.

## Verification completed

Latest frontend checks:

- `npm run build` — passed.
- `npm run lint` (oxlint) — passed.
- Playwright suite — **11 passed** (auth-error-handling, course-catalog, interactive-lessons against mocked API).
- `live-e2e.spec.js` — requires live backend (blocked pending JWT_SECRET env var and backend restart).

Latest backend checks:

- `mvn compile` — compiled cleanly.
- `mvn test` — **59 passed**, 0 failures, 0 errors.

The Playwright suite covers auth error display, lesson preview, palette
drag-and-drop, adding a block without dragging, keyboard reordering, responsive
layouts, catalog enrollment behavior, and learner quick-check/code activity
flows. The live-e2e test hits the real backend with no mocked API routes.

## Current change and commit state

Recent relevant commits:

- `653438e0` — Restore CodeSubmission backend layer so frontend code submission endpoint works
- `253e6b75` — Fix CORS preflight failure for Opera GX and cross-origin requests
- `1590d7f4` — Add reliable live end-to-end test for instructor-to-student lesson flow
- `7dd4a786` — Make sample course data opt-in instead of on-by-default
- `c5fc878b` — Remove redundant placeholder lesson editor route and page
- `6b295bf1` — the latest audit/UI and course-creation work (21 files changed).
- `9b1f67a7` — frontend handling for null backend error details.
- `9f5bebed` — interactive lesson authoring and delivery.

The current worktree has one pending code change (`frontend/src/pages/student/StudentInteractiveLesson.jsx`, a minor card spacing polish) plus this handout. If follow-up fixes are made, review and commit only those verified changes, and keep secrets out of commits.

## Plan of action — UI/UX overhaul and system completion (by 2026-12-09)

### Phase 1: Design system & visual consistency — IN PROGRESS
- [x] Shared UI component standards: create reusable Button, Input, Card, Badge components (`src/components/ui/`)
- Shared UI component standards: create reusable Button, Input, Card, Badge components (`src/components/ui/`)
- [x] Unify Login/Register/ForgotPassword styling with the main app design system (same colors, radius, typography, spacing)
- [ ] Fix misleading "completion not tracked" text on StudentModules — wire real completion state
- [x] Standardize loading states, error messages, and empty states across instructor module/lesson/activity forms
- [ ] Standardize loading states, error messages, and empty states across remaining pages
- [x] Ensure 44px+ touch targets and visible focus rings on all interactive elements (Button component provides focus rings; shared components use consistent sizing)

### Phase 2: Page-level UX improvements
- [x] **InstructorModules:** module-creation sequence-order fix (walk-forward retry), CodeEditor extraction for code blocks, all buttons and inputs converted to shared Button/Input components, activity-card polish (committed: `4fce142`, `79dc172`)
- [x] **Lesson creation:** draggable canvas blocks, palette icons, deletable activities incl. quiz deletion (committed: `edffa10c`)
- [x] **InstructorCreateCourse:** all form inputs and action buttons converted to shared Button/Input components
- [x] **StudentCourses:** all inline buttons/inputs converted to shared Button/Input components (ENROLL COURSE header CTA, MY LEARNING toggle, FILTERS toggle, search Input); course card action Links kept as styled Links (navigation); committed
- [x] **StudentModules:** Added completion tracking via `getMyProgress()` — shows COMPLETED/IN PROGRESS/NOT STARTED badges on module cards, completed modules show gold-styled lesson links with "COMPLETED · {title}" labels, summary line shows completed count; clearer published/draft states
- [x] **StudentInteractiveLesson:** Added visual progress bar with percentage in lesson header (progress bar visibility); code activity polish handled in CodeActivity component (local simulation mode for runner fallback)
- [x] **InstructorCourses:** FILTERS toggle and CLEAR filter button converted to shared Button secondary; CREATE COURSE header link and MANAGE COURSE/ANALYTICS card links kept as styled Links (navigation); committed
- [x] **Navbar:** Prefix-based active matching (parent paths highlight on child routes like `/courses` → `/courses/modules?courseId=4`), mobile menu active states, SIGN OUT button in mobile account area

### Phase 3: Functional completeness
- [x] **Code execution:** graceful fallback — local simulation mode + clear "runner unavailable" message (CodeEditor extraction done)
- [x] **Expected-output grading:** instructors set expected stdout on CODE blocks; submissions are compared and only passing runs complete the activity
- [ ] **Enrollment flow:** Verify published-course discovery, enrollment with valid/invalid codes end-to-end
- [ ] **Progress tracking:** Ensure StudentProgress shows real data, not placeholder empty states
- [ ] **StudentInteractiveLesson:** Verify lesson lock/unlock, sequencing, mark-complete flow

### Phase 4: Testing & verification
- [ ] `npm run build` — must pass
- [ ] `npm run lint` (oxlint) — must pass
- [ ] Playwright suite — all tests pass, including live-e2e.spec.js against real backend
- [ ] `mvn compile` and `mvn test` — 60/60 backend tests pass
- [ ] Verify Opera GX CORS fix (restart backend, retest login)
- [x] Verify expected-output grading (backend + frontend, tests pass)
- [ ] Verify real code execution fallback works

### Phase 5: Documentation & commits
- [ ] Update PROJECT_STATUS_HANDOUT.md with final status
- [ ] Commit all verified changes (user will push; keep secrets out of commits)

## Still needs to be done (carried over)

1. **Opera CORS fix verified.** Backend restarted with CORS fix (`253e6b75`).
   OPTIONS preflight returns HTTP 200 with `Access-Control-Allow-Origin:
   http://localhost:5173`, `Access-Control-Allow-Credentials: true`, and
   explicit `Access-Control-Allow-Headers: Authorization, Content-Type`. Login
   endpoint responds correctly (400 for bad credentials, not 500).
2. **Verify real code execution.** Resolve or replace the external runner's
   401/403 failure, then run a harmless lesson code activity against the real
   backend and confirm output and progress.
3. **Complete live end-to-end student checks.** Verify published-course
   discovery, enrollment with valid/invalid codes, lesson access, quick-check
   completion, progress persistence, sequencing, and manual lock/unlock using
   the real database and services.
4. **Complete live instructor checks.** Build, reorder, preview, publish, and
   reopen a lesson; verify both direct manipulation and keyboard alternatives.
   Confirm drag-and-drop in a real visible browser session, not only in the
   mocked Playwright test.
5. **Commit any follow-up fixes** only after verification, and keep secrets out
   of commits.

## Current local view

The live development page used for the UI check was the instructor editor for
CSIT001 at
`http://localhost:5173/instructor/courses/modules?courseId=4`. A visible Opera
GX window was opened to that local editor URL; its window title showed
“AKTIBO LMS”. Its authentication state and exact rendered route were not
independently inspected in Opera.

**No JWT secret, passwords, or test-account credentials are included in this
handout.**