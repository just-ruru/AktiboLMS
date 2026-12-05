# AKTIBOLMS Frontend Implementation Tracker

> Living handoff for the integrated frontend in `dev`. Update the per-screen status, backend contract, and verification record as each screen is finished. This document distinguishes confirmed implementation from work still awaiting Figma/API evidence.

## Current integration cleanup

- The frontend adapter uses live API calls only; mock profile, course, and module fixtures and the `VITE_ENABLE_MOCK_DATA` switch have been removed.
- Profile pages render server-provided fields only. Unsupported profile fields and nonfunctional sample-fill controls are omitted.
- Yellow integration-status banners and prototype-only confirmation pages have been removed. Failed or unavailable actions report inline feedback; no reset email or support request is claimed as sent.
- Static prototype lesson, quiz, and enrollment-confirmation routes have been removed. The interactive lesson page shows backend-loaded lesson blocks and completion controls only.
- The screen ledgers below record historical UI verification from earlier iterations and are not a current inventory of routes or controls.

## Mission and constraints

- Implement the remaining desktop-first application screens against the Figma frames; preserve responsive behavior and keyboard/screen-reader access.
- Complete one screen end-to-end before starting the next: layout, content, states, interactions, integration boundary, and visual verification.
- Match Figma for layout, typography, color, content, and assets. Do not fabricate Figma/backend data to fill a UI.
- Keep forms backend-ready: use only confirmed request/response contracts and server-sourced options. Where an API is unavailable, use neutral empty states and action-scoped error feedback; never simulate success.
- Motion and transitions should feel intentional and premium, respect reduced-motion preferences, and never obscure task feedback.
- Do not use mock profile, course, or module records as substitutes for backend data.
- This is a frontend-only branch. The goal is to merge alongside the backend-only branch in `dev`, not to invent a parallel backend contract.

## Confirmed project setup

- Frontend stack: React, JavaScript/JSX, Vite, React Router DOM, Tailwind CSS, and oxlint.
- Frontend app directory: `frontend/`.
- The current frontend route table is in `frontend/src/App.jsx`.
- Current routes in source: `/`, `/login`, `/register`, `/forgot-password`, `/choose-role`, `/pricing`, `/help`, `/account-profile`, `/account-profile/edit`, `/account/security`, `/account/instructor-profile`, the student workspace (`/courses`, `/courses/modules`, `/courses/enroll`, `/courses/lessons`, `/courses/progress`), the instructor workspace (`/instructor/courses`, `/instructor/courses/modules`, `/instructor/courses/new`, `/instructor/lessons/edit`, `/instructor/practice/edit`, `/instructor/publish/review`, `/instructor/analytics`, `/instructor/progress`), `/overlays`, and a catch-all `*` that renders the not-found screen. Legacy `/courses/subjects` and `/courses/subjects/modules` routes redirect to `/courses/modules`; `/instructor/courses/subjects` redirects to the instructor course list.
- The not-found screen is `frontend/src/pages/NotFound.tsx`; it keeps the site shell, states that the address does not match a screen, and offers `HOME` and `HELP & SUPPORT`.
- npm scripts: `dev`, `build`, `lint`, `test:e2e`, and `preview`; browser tests use the checked-in `frontend/playwright.config.ts`.
- Figma file key: `pbwH8HfRI2LyN2nJI9IKID`.
- Desktop login frame: `24:7`. Desktop registration frame: `25:44`.

## Backend contract and data integrity

### Confirmed profile contract

The backend-only branch exposes student profile operations by explicit ID:

- `GET /api/students/{id}`
- `PUT /api/students/{id}`

The frontend `Profile` shape currently follows the backend response fields: `id`, `studentId`, `firstName`, `lastName`, `email`, optional nullable `description`, `active`, `createdAt`, and `updatedAt`.

- The boolean is serialized as `active`, not `isActive`: the Spring service exposes an `isActive()` getter and Jackson writes the property name `active`. The frontend interface was corrected to match the wire format rather than translating it, so `frontend/src/lib/backendAdapter.ts` declares `active: boolean` and `frontend/tests/register.spec.ts` mocks `active: true`.

The login response now includes a role and user record. The frontend keeps the bearer token and user in tab-scoped session storage, and profile reads use the authenticated user's ID.

### Frontend data

- Profile, course, module, enrollment, lesson, progress, and analytics records are read from the backend API.
- The frontend has no mock profile/course/module fixture switch. Empty and error states do not populate example records.

### Confirmed registration, course, and authentication contracts

The backend-only branch exposes student creation:

- `POST /api/students` accepts `StudentRequest`: required `studentId`, `firstName`, `lastName`, `email`, `password`; optional `description`.
- Success is HTTP `201` with `StudentResponse` (password omitted). Duplicate email/student ID may return `400` or `409`; validation returns `400` with a field-to-message `details` map.
- The backend hashes the submitted password with BCrypt before storage.
- The backend does not accept `phone` or `courseId` on student creation. `GET /api/courses` lists published courses for the student catalogue; instructors use `/api/courses/manage` for draft and published courses.
- `POST /api/auth/login` accepts email and password and returns a bearer token, role, and user record. The frontend routes students and instructors to their respective workspaces.
- Student enrollment, lesson content blocks, module progress, course analytics, quizzes, and code submissions have backend endpoints. Email delivery/reset-link handoff, email verification, and support submission remain unavailable.
- Backend local base URL documented by its README is `http://localhost:8080`; CORS allows `http://localhost:5173` for `/api/**`. Keep the base URL configurable through frontend environment configuration, not embedded in page code.

Until the relevant endpoint is confirmed, screens must not claim successful authentication, email delivery, role assignment, password change, enrollment, or support submission. Registration may call the confirmed student-creation endpoint but must state accurately that login/email verification are not available.

### Confirmed instructor contract

The backend-only branch exposes instructor CRUD: `POST /api/instructors`, `GET /api/instructors/{id}`, `GET /api/instructors`, `PUT /api/instructors/{id}`, and `DELETE /api/instructors/{id}`.

- `InstructorRequest` mirrors `StudentRequest`: required `instructorId`, `firstName`, `lastName`, `email`, `password` (6–255 characters); optional `description`. The update service re-hashes the password when one is supplied and returns `400` for duplicates, `404` for an unknown or inactive record.
- Authenticated instructor profiles can be loaded by the current session ID. Instructor self-registration is still not represented by a frontend registration screen.
- No instructor registration screen exists in the Figma inventory yet, so a pricing or role call-to-action for instructors routes to the role-selection screen rather than to an unimplemented form.

### Confirmed course, module, and assignment contracts

The backend exposes course, module, lesson-content, enrollment, progress, quiz, submission, and analytics endpoints. The frontend currently binds the core catalogue, module, enrollment, lesson-block, progress, and analytics flows.

- `GET /api/courses` returns a Spring `Page`, so the JSON body is `{ "content": [...], "pageable": ..., "totalElements": ... }`. The frontend adapter unwraps `content`; list endpoints accept `page`, `size`, and `sort` query parameters.
- `GET /api/courses/{id}`, `POST /api/courses`, `PUT /api/courses/{id}`, `DELETE /api/courses/{id}` cover single-course reads and writes.
- `CourseRequest` is `{ courseCode, courseTitle, description, units, status }` with `units` validated positive and `status` restricted to `DRAFT`, `PUBLISHED`, `ARCHIVED`.
- `GET /api/courses/{courseId}/modules`, `POST /api/courses/{courseId}/modules`, `PUT /api/courses/{courseId}/modules/{moduleId}`, `DELETE /api/courses/{courseId}/modules/{moduleId}` cover the module tree of one course.
- `CourseModuleRequest` is `{ moduleTitle, sequenceOrder, published }` with `sequenceOrder` validated positive. Responses carry the booleans `published` and `archived` (not `isPublished`/`isArchived`).
- `GET /api/courses/assignments`, `POST /api/courses/assignments`, `DELETE /api/courses/assignments` manage instructor-to-course assignments. `CourseAssignmentRequest` is `{ instructorId, semester, academicYear, role }`.
- `frontend/src/lib/backendAdapter.js` sends the session bearer token for protected calls and implements auth, profile, course, module, assignment, enrollment, lesson-content, progress, and analytics requests. Failures are surfaced as `BackendRequestError`.

Password reset tokens can be consumed by the backend but there is no email delivery to issue them to users. Email verification, support tickets, course categories, detailed learner rosters, and notifications also remain unavailable. The course hierarchy is course → modules → activities. Quiz and code-submission APIs exist, but their interactive frontend controls are not yet wired to them.

### Confirmed profile update contract

`PUT /api/students/{id}` mirrors the creation payload (`StudentRequest`): `studentId`, `firstName`, `lastName`, `email`, and `password` are required, `description` is optional.

- The request ID is taken from the authenticated student session. The adapter sends the record's `studentId` and `description` unchanged so an edit never erases them.
- `password` is validated as required (`@NotBlank`) even though the service only re-hashes it when a value is present. A profile update therefore has to carry a password, so the Edit profile screen collects one instead of pretending a save is possible. The service stores the submitted password again, so the screen asks for the current password.
- The service returns `400` for validation failures and duplicate email/student ID, and `404` for an unknown or inactive record. Duplicate email is the realistic conflict for this screen.
- The backend exposes no field for a phone number, date of birth, gender, or a separate display name. Unsupported profile fields are omitted rather than shown as editable inputs.

### Confirmed password change contract

`POST /api/auth/change-password` accepts `currentPassword` and `newPassword` for the authenticated account and verifies the current BCrypt hash before storing a new one.

- The adapter sends both fields with the session bearer token; the backend rejects an incorrect current password.
- The screen asks for at least 8 characters (the frame's guidance) while the service accepts 6; the stricter client rule is safe and documented.

## Historical screen completion ledger

A screen is complete only after its Figma frame has been inspected, every visible state/control has been implemented, no unsupported data has been invented, and the verification record includes a fresh build/lint result plus browser evidence at the intended desktop size. Responsive checks are recorded where Figma has no mobile frame.

| Screen | Figma frame | Source/status | Backend readiness | Verification |
| --- | --- | --- | --- | --- |
| Landing page | Existing landing frame (see prior implementation record) | Implemented in earlier work; not re-audited in this continuation | Static/contract-aware | Prior work; recheck only if shared components change materially |
| Login | `24:7` | Connected in `frontend/src/pages/Login.jsx` | Authenticated by `POST /api/auth/login`; role directs the user to the student or instructor workspace | Browser integration is newly connected; re-run visual/browser verification after integration. |
| Registration | `25:44` | Connected in `frontend/src/pages/Register.jsx` | Creates the student then directs to sign-in; email verification is not implemented | Existing registration contract retained; re-run browser verification after integration. |
| Choose your role | `149:2` | Complete in `frontend/src/pages/ChooseRole.tsx` | No role-assignment or session endpoint exists; the screen routes to a workspace and states that roles are not saved yet | Figma inspected and screenshot captured at 1440 × 960. Runtime geometry matches: header 104px, role workspace 715px, panel x=180, y=161.5, 1080 × 600px, footer inset 13px + 128px footer. The panel reproduces the 108px introduction, the two 488 × 276 role cards, the gold `CONTINUE AS STUDENT` / `CONTINUE AS INSTRUCTOR` buttons, the `BACK TO SIGN IN` link, and the closing note. The `LOG IN` nav item carries the current-page indicator because the frame sits in the sign-in flow. No API call is made on either choice. Five Playwright cases pass (desktop geometry, student destination, instructor destination, no role persistence, narrow-screen stacking without overflow). Build passes; lint retains the unrelated Account Profile warning at line 24. |
| Account Profile (student) | `92:49` | Complete in `frontend/src/pages/AccountProfile.tsx` (rewritten for Figma parity) | `GET /api/students/{id}` requires an explicit ID and no current-user/session endpoint exists; values render from the loaded record and fall back to `Not available` | Figma inspected and screenshot captured at 1440 × 1240. Runtime geometry matches: header 104px, introduction band 208px, sidebar x=72 w=312px, details card x=416, y=352, 952px wide, `/assets/avatar.svg` at 219 × 219px, footer inset 24px + 128px footer. The Figma sample student identity (Hoshimi Miyabi, miyabi.hoshimi@hand.org, +1 650-213-7390) is never rendered. Deviation from the frame: a fourth uniform grid row carries the backend-only `Student ID` and `Description` fields, because the backend exposes them and hiding real data would be a worse outcome than an extra row. The band shows a gold `TEST DATA` notice while `VITE_ENABLE_MOCK_DATA` is on, and a disconnected-state notice otherwise. Six Playwright cases pass (desktop geometry, every field label plus both `+ Add` controls, no sample identity presented, labeled test-data banner, `MY ACCOUNT` marked current, no horizontal overflow at 320/390/768/1024/1440). Build passes; lint is clean (the previous `react(set-state-in-effect)` warning is resolved). |
| Instructor Account Profile | `142:478` | Complete in `frontend/src/pages/InstructorAccountProfile.tsx` | Instructor CRUD exists (`GET`/`POST`/`PUT`/`DELETE /api/instructors`) but every endpoint needs an explicit record ID and no current-user/session endpoint supplies one; identity fields render as unavailable and every edit action reports that there is no signed-in instructor record | Figma inspected and screenshot captured at 1440 × 1142. Runtime geometry matches: header 104px, introduction band 208px, sidebar x=72 w=312px, details card x=416, y=352, 952 × 613px, footer inset 24px + 128px footer. The Figma sample identity (Mara Santos, phone, email) is never rendered; the sidebar shows `Not connected` / `Waiting for a signed-in instructor`, the four identity fields show `Not available`, and the Date of birth / Gender cells keep the Figma `+ Add` empty states as controls that report the missing identity source. Deviation from the frame: Figma overlays an `+ Add` link and an empty-state box in the same slot; the implementation renders only the empty-state control so the two do not overlap. Six Playwright cases pass (desktop geometry, no sample identity presented, no backend call, `MY ACCOUNT` marked current, edit action reports unavailable, no horizontal overflow at 320/390/768/1024/1440). Build passes; lint retains the unrelated Account Profile warning at line 24. |
| Pricing and access | `174:2` | Complete in `frontend/src/pages/Pricing.tsx` | No pricing or payment endpoint exists; the screen states that monetary pricing has not been defined and no payment is collected, and no price is ever rendered | Figma inspected and re-verified at 1440 × 1220. Runtime geometry matches: notice band x=72, y=312, 1296 × 84px; the three plan cards at x=72 / 512 / 952, y=420, 416 × 432px; the two closing cards at x=72 / 732, y=876, 636 × 184px. Seven Playwright cases pass (desktop geometry, every access option and call to action, the no-price/no-payment statement, a guard that no numeric price is rendered at all, the current-section marker, every call-to-action href, and no horizontal overflow at 320/390/768/1024/1440). The pricing spec's "log in" assertion is scoped to `main` because the navbar, the content call to action, and the footer each carry a "log in" link. |
| Help and support | `174:226` | Complete in `frontend/src/pages/HelpSupport.tsx` | No support-submission endpoint exists; the form is usable for layout review but nothing is transmitted and no delivery is claimed | Figma inspected and screenshot captured at 1440 × 1220. Runtime geometry matches: quick-help card x=72, y=312, 636 × 748px; support card x=732, y=312, 636 × 748px. The eight topics are static explanatory copy and are answered by an accessible tab-like control. The support form starts blank; the `USE SAMPLE DETAILS` helper fills only clearly invalid values (`Test Learner`, `student@example.invalid`). Submitting navigates to `/help/request-sent`, which states that support submission is not connected and that no message has been sent; the browser suite asserts zero API calls on that path. Eight Playwright cases pass (desktop geometry, topic list and answers, blank form, sample helper, no-request/no-success, missing-field validation, way back, responsive widths). |
| Support request sent | `174:1001` | Complete in `frontend/src/pages/SupportRequestSent.tsx` | No support endpoint exists; the screen is an explicit preview state and reports only the address the visitor typed | Reached from the Help screen with the address carried in router state. The body states that support submission is not connected and that no message has been sent; it never shows a request identifier, a ticket number, or a delivery claim. Covered by the Help and support spec's "never claims a support request was sent" case, which asserts zero API calls. |
| Edit profile | `174:450` | Complete in `frontend/src/pages/EditProfile.tsx` | Confirmed `PUT /api/students/{id}` contract implemented in the adapter; the request needs the record ID and a password, and no current-user/session endpoint provides either yet | Figma inspected and screenshot captured at 1440 × 1220. Runtime geometry matches: header 104px, introduction band 176px, sidebar x=72 w=288px, form card x=384, y=312, 984px wide, footer inset 32px + 128px footer. The Figma sample identity is never shown; the form is prefilled from the loaded record and the band labels the local fixture as `TEST DATA`. Documented deviations, all driven by the confirmed contract: a `Password` row is added because the update endpoint validates `password` as required; `Mobile number`, `Date of birth`, and `Gender` render as disabled inputs reading "Not stored by the backend yet"; `Display name` is a read-only field derived from first and last name; the `USE SAMPLE CHANGES` helper fills the fields the service can store with clearly invalid test values instead of the frame's phone/birthday/gender sample, and the guidance copy was rewritten to match. Ten Playwright cases pass (desktop geometry, every field, no sample identity, sidebar and navbar current state, prefilled fixture values, sample preview plus confirmed save, blocked incomplete change, cancel without saving, no horizontal overflow at 320/390/768/1024/1440) and three disconnected-state cases pass against a fixture-free server (`npm run test:e2e:disconnected`: unusable fields, save reports unavailable with no API call, no sample identity). Build passes; lint is clean. |
| Security | `174:637` | Complete in `frontend/src/pages/AccountSecurity.tsx` | Confirmed `PUT /api/students/{id}` write path implemented in the adapter (`changePassword`); no session endpoint means there is no record to update yet, and the service does not verify the current password | Figma inspected and screenshot captured at 1440 × 1220. Runtime geometry matches: header 104px, introduction band 176px, sidebar x=72 w=288px, change-password card x=384, y=312, 984 × 480px, guidance card y=816, 984 × 244px, footer inset 32px + 128px footer. The frame's `Prototype preview only · No real password or account is updated.` note is replaced with accurate service copy. Documented deviations, all forced by the confirmed contract: the current password never leaves the browser because the endpoint has no field for it, and the screen says so instead of implying it was verified; the sidebar advisory is security-specific (`A STRONGER PASSWORD`) because the frame's `YOUR CHANGES, YOUR CHOICE` text describes a cancel action this screen does not have; the sample helper is offered only against the local fixture, since submitting known test credentials to a real account service would set a known password; the length guidance asks for 8 characters while the service accepts 6. Eleven Playwright cases pass (desktop geometry, every field and action, current-section and navbar state, empty fields and no prototype copy, sample preview without saving, show/hide preserving values, blocked mismatch, blocked short password, update confirmed only by the service, recovery link plus back navigation, no horizontal overflow at 320/390/768/1024/1440) and three disconnected-state cases pass against a fixture-free server (`npm run test:e2e:disconnected`: disconnected notice, update unavailable with zero API calls, no sample credentials presented). Build passes; lint is clean. |
| Verify email | `174:942` | Complete in `frontend/src/pages/VerifyEmail.tsx` | No email-verification or email-sending endpoint exists; the screen is an explicit preview and never claims a message was sent | Figma inspected and screenshot captured at 1440 × 1024. Runtime geometry matches: card x=380, y=200, 680 × 600px. The address comes from router state — the registration screen carries the address the service returned — and falls back to "No email address was given" when none was supplied. The body states that no email is sent and that the demo link previews verification. Fifteen Playwright cases cover the whole recovery/verification chain (`tests/recovery-flow.spec.ts`), including the register → verification hand-off, and four disconnected cases (`tests/recovery-flow.disconnected.spec.ts`) assert that the preview never presents itself as a delivery confirmation. |
| Password Recovery | `34:143` | Complete in `frontend/src/pages/ForgotPassword.tsx` | Reset-request endpoint unverified; no request is sent and no delivery is claimed | Figma inspected and screenshot captured at 1440 × 1024. Runtime geometry matches: header 104px, workspace 792px, card x=410, y=220, 620 × 560px, footer 128px, no horizontal overflow at 320/390/768/1024/1440. The `USE SAMPLE EMAIL` helper fills only the invalid test address `student@example.invalid` and labels it as test-only. Submitting now navigates to `/forgot-password/sent` carrying the address in router state, because the Figma chain needs a real destination; that destination is the screen that states that no email is sent and that no reset service is connected. Five Playwright cases pass (geometry/blank field, sample helper, no-request/no-success, keyboard order, responsive widths); the no-request/no-success guarantee was re-pointed at the destination screen, so it got stronger. |
| Reset link sent | `142:333` | Complete in `frontend/src/pages/ResetLinkSent.tsx` | Do not show as a real delivery confirmation until API exists; the screen says in the body and in the guidance box that no email is sent and that no reset service is connected | Figma inspected and screenshot captured at 1440 × 1024. Runtime geometry matches: card x=380, y=190, 680 × 620px. The screen shows the address the visitor typed, offers a demo reset link into `/reset-password`, and its resend control reports that no email is sent rather than claiming a new message. Covered by `tests/recovery-flow.spec.ts`. |
| Set new password | `174:824` | Complete in `frontend/src/pages/SetNewPassword.tsx` | Reset-token contract unverified; there is no reset-token endpoint. The only confirmed password write path is `PUT /api/students/{id}`, which the screen uses through `backend.changePassword` when a profile is loaded | Figma inspected and screenshot captured at 1440 × 1024. Runtime geometry matches: card x=410, y=150, 620 × 700px. Validation order is empty → shorter than 8 characters → mismatch → no connected profile → the confirmed write. The `USE SAMPLE DETAILS` helper is disabled unless a profile is actually loaded, so known credentials are never offered against a real account; the guidance copy switches to state that password recovery is not connected. Covered by `tests/recovery-flow.spec.ts` and by `tests/recovery-flow.disconnected.spec.ts`, which asserts the helper stays disabled and that a submit with no connected profile reports that no password was changed, with zero API calls. |
| Password updated | `174:883` | Complete in `frontend/src/pages/PasswordUpdated.tsx` | Success state follows the confirmed backend response; the screen distinguishes a real update from a prototype-only one | Figma inspected and screenshot captured at 1440 × 1024. Runtime geometry matches: card x=380, y=260, 680 × 480px. The final line is state-dependent: a real update says the password has been changed, and the prototype path says "Prototype only · No real password has been changed." Covered by `tests/recovery-flow.spec.ts`. |
| Figma overlays and variants | `174:1469`, `174:1478`, `174:1490` | Complete in `frontend/src/components/overlays/`; each overlay is now attached to its owning screen | Overlays render only the copy their owner supplies: the logout dialog states that only the preview session is reset (no session endpoint exists), the picker lists the courses `GET /api/courses` returned, and the validation dialog names the fields the owning form requires | Three Playwright cases cover the preview page (open/close, Escape, `aria-modal`). Three ownership cases pass: the account profile opens the logout dialog and returns to `/login` from it; the create-course form opens the validation dialog when required fields are missing; the enrol screen opens the picker and lists the API courses. Screenshots: `frontend/docs/screenshots/overlay-*-1440x1220.png`. |

## Historical screen completion ledger — student, instructor, and prototype screens

These rows were added after the 25 frames below were implemented. Each row records the frame, the file that implements it, the backend contract it binds to, and the evidence that was collected. "Neutral" means the frame's panel is reproduced but its records are replaced by an explicit statement of what is not connected — no Figma sample value is ever rendered as a backend record.

| Screen | Figma frame | Source/status | Backend readiness | Verification |
| --- | --- | --- | --- | --- |
| Student · Courses | `109:4` | Complete in `frontend/src/pages/student/StudentCourses.tsx` | `GET /api/courses`; course code, title, units, status | Two Playwright cases: the catalogue renders the courses the API returned, and the page stays inside 320/390/768/1024/1440px. Screenshot `frontend/docs/screenshots/student-courses-109-4-1440x1220.png`. |
| Student · Course subjects | `109:42` | Retired; legacy route redirects to the course modules screen | Courses contain modules directly; subjects are not part of the course model | The `/courses/subjects` URL is retained only as a redirect for older links. |
| Student · Course modules | `109:80` | Active at `frontend/src/pages/student/StudentModules.jsx` | `GET /api/courses` and `GET /api/courses/{id}/modules`; modules and their activities belong directly to a course | The module screen is the direct next step from a course. Screenshot `student-subject-modules-109-80-1440x1220.png` is a historical design reference. |
| Student · Enroll course | `109:813` | Complete in `frontend/src/pages/student/StudentEnrollCourse.tsx` | `GET /api/courses` for the catalogue; enrolment itself has no endpoint and is never claimed | Three Playwright cases: the catalogue shell renders with real course data and no invented enrolments, the `ENROLL COURSE` control opens the select-an-option overlay with the API courses and reports that enrolment is not connected, and the page has no horizontal overflow. Screenshot `student-enroll-course-109-813-1440x1220.png`. |
| Student · Interactive lesson | `109:118` | Complete in `frontend/src/pages/student/StudentInteractiveLesson.tsx` | Lessons have no endpoint; reading, code and quick-check panels are neutral | Two Playwright cases: the frame's module navigation, reading panel, coding activity and quick check render with neutral content and no invented lesson data, and the page has no horizontal overflow. Screenshot `student-interactive-lesson-109-118-1440x1220.png`. |
| Student · Multimedia lesson | `140:128` | Complete in `frontend/src/pages/student/StudentMultimediaLesson.tsx` | Multimedia assets have no endpoint; the player panels are neutral | Two Playwright cases: the frame's video, transcript and quick-check composition renders with neutral content, and the page has no horizontal overflow. Screenshot `student-multimedia-lesson-140-128-1440x1220.png`. |
| Student · Practice feedback | `140:254` | Complete in `frontend/src/pages/student/StudentPracticeFeedback.tsx` | Practice and feedback have no endpoint; the feedback panels are neutral | Two Playwright cases: the frame's feedback composition renders with no invented question data, and the page has no horizontal overflow. Screenshot `student-practice-feedback-140-254-1440x1220.png`. |
| Student · Module complete | `140:380` | Complete in `frontend/src/pages/student/StudentModuleComplete.tsx` | `GET /api/courses` and `GET /api/courses/{id}/modules` for identity; completion has no endpoint and is never claimed | Two Playwright cases: the frame's completion composition renders with neutral content, and the page has no horizontal overflow. Screenshot `student-module-complete-140-380-1440x1220.png`. |
| Student · Learning progress | `140:2` | Complete in `frontend/src/pages/student/StudentProgress.tsx` | `GET /api/courses` and `GET /api/courses/{id}/modules` for identity; progress figures have no endpoint | Two Playwright cases: the frame's progress composition renders with no invented progress data, and the page has no horizontal overflow. Screenshot `student-learning-progress-140-2-1440x1220.png`. |
| Instructor · Courses | `109:491` | Complete in `frontend/src/pages/instructor/InstructorCourses.tsx` | `GET /api/courses`; course code, title, units, status | Five Playwright cases: the frame's desktop layout, no Figma sample course data presented as backend values, the courses nav item marked current, the create-course link pointing at the implemented route, and no horizontal overflow. Screenshot `instructor-courses-109-491-1440x1220.png`. |
| Instructor · Course subjects | `109:620` | Retired; legacy route redirects to the instructor course list | Courses contain modules directly; subjects are not part of the course model | The `/instructor/courses/subjects` URL is retained only as a redirect for older links. |
| Instructor · Course modules | `109:714` | Active at `frontend/src/pages/instructor/InstructorModules.jsx` | Course and module APIs; modules and activities are managed directly within a course | The instructor course list links to its module/activity management screen. The old screenshot is a historical design reference. |
| Instructor · Create course | `109:156` | Complete in `frontend/src/pages/instructor/InstructorCreateCourse.tsx` | `POST /api/courses`; a course is created only after the confirmed endpoint returns | Six Playwright cases: the form renders with every confirmed field, a valid submission creates the course and redirects to the list, missing required fields open the form-validation overlay, no sample data is presented as backend values, and the page has no horizontal overflow. Screenshot `instructor-create-course-109-156-1440x1220.png`. |
| Instructor · Lesson editor | `109:194` | Complete in `frontend/src/pages/instructor/InstructorLessonEditor.tsx` | Lessons have no endpoint; the editor panels are neutral | Four Playwright cases: the frame's editor layout, a neutral editor state, no sample data presented as backend values, and no horizontal overflow. Screenshot `instructor-lesson-editor-109-194-1440x1220.png`. |
| Instructor · Practice editor | `140:756` | Complete in `frontend/src/pages/instructor/InstructorPracticeEditor.tsx` | Practice has no endpoint; the editor panels are neutral | Four Playwright cases: the frame's editor layout, a neutral editor state, no sample data presented as backend values, and no horizontal overflow. Screenshot `instructor-practice-editor-140-756-1440x1220.png`. |
| Instructor · Publish review | `140:881` | Complete in `frontend/src/pages/instructor/InstructorPublishReview.tsx` | `GET /api/courses`, `GET /api/courses/assignments`, `PUT /api/courses/{id}`; the publish action is backed by the confirmed update endpoint | Four Playwright cases: the frame's review layout, a neutral state when no course is ready, no sample data presented as backend values, and no horizontal overflow. Screenshot `instructor-publish-review-140-881-1440x1220.png`. |
| Instructor · Course analytics | `140:506` | Complete in `frontend/src/pages/instructor/InstructorCourseAnalytics.tsx` | Analytics have no endpoint; the chart and stat panels are neutral | Five Playwright cases: the frame's analytics layout, a neutral analytics state, empty chart and table frames with no invented data, no sample data presented as backend values, and no horizontal overflow. Screenshot `instructor-course-analytics-140-506-1440x1220.png`. |
| Instructor · Learner progress | `140:631` | Complete in `frontend/src/pages/instructor/InstructorLearnerProgress.tsx` | Learner rosters and progress have no endpoint; the table panels are neutral | Five Playwright cases: the frame's roster layout, a neutral progress state, an empty recorded-activity table with no invented data, no sample data presented as backend values, and no horizontal overflow. Screenshot `instructor-learner-progress-140-631-1440x1220.png`. |
| Prototype · Final practice question | `142:3` | Complete in `frontend/src/pages/prototype/PrototypeFinalPractice.tsx` | An interaction prototype: no attempt is submitted and no answer is graded | Six Playwright cases: the screen renders, three single-answer options are shown, one answer can be selected, no real grade or saved submission is claimed, the back link points at an implemented route, and no width overflows. Screenshot `prototype-final-practice-142-3-1440x1220.png`. |
| Prototype · Quick check results | `142:105` | Complete in `frontend/src/pages/prototype/PrototypeQuickCheckResults.tsx` | An interaction prototype: the score is labelled as prototype data and no check is submitted or graded | Six Playwright cases: the screen renders, the sample score is labelled as prototype data, the review takeaways are listed, no real submission or grade is claimed, the action buttons point at implemented routes, and no width overflows. Screenshot `prototype-quick-check-results-142-105-1440x1220.png`. |
| Prototype · Loops and iteration | `142:207` | Complete in `frontend/src/pages/prototype/PrototypeLoopsIteration.tsx` | An interaction prototype: the code execution and quiz result are prototype content only | Six Playwright cases: the screen renders, the module outline with statuses is listed, the Python activity is shown, the quick check and its feedback are shown, no real quiz save or module completion is claimed, and no width overflows. Screenshot `prototype-loops-iteration-142-207-1440x1220.png`. |
| Prototype · Enrollment confirmed | `142:387` | Complete in `frontend/src/pages/prototype/PrototypeEnrollmentConfirmed.tsx` | An interaction prototype: no enrolment was created | Six Playwright cases: the screen renders, the course details panel is labelled prototype content, no real enrolment is claimed, the back link points at an implemented route, and no width overflows. Screenshot `prototype-enrollment-confirmed-142-387-1440x1220.png`. |

## Figma frame inventory — student, instructor, prototype, and overlay sections

`get_metadata` on the file's top-level pages shows four sections beyond the public/account section this tracker originally covered. The mission says "all remaining pages and screens based on figma", so all four are in scope and all 25 frames are mapped to a route below.

The rule every frame in this table follows: the frame's **composition** is reproduced (page shell, panels, headings, control types, measured geometry), and the frame's **records** are only shown when the confirmed backend can supply them. Where no endpoint exists, the panel keeps its shape and carries an explicit neutral state that says what is not connected. A frame is never reduced to a single generic notice, and Figma sample content is never presented as a real record.

### Student view · Desktop

| Figma node | Frame | Route | Source file | Backend source | Records shown |
| --- | --- | --- | --- | --- | --- |
| `109:4` | Student · Courses | `/courses` | `frontend/src/pages/student/StudentCourses.tsx` | `GET /api/courses` | Course code, title, units, status |
| `109:80` | Student · Course modules | `/courses/modules` | `frontend/src/pages/student/StudentModules.jsx` | `GET /api/courses`, `GET /api/courses/{id}/modules` | Module title, sequence order, published flag |
| `109:813` | Student · Enroll course | `/courses/enroll` | `frontend/src/pages/student/StudentEnrollCourse.tsx` | `GET /api/courses`, `GET /api/courses/{id}/modules` | Course and module list; the enrolment itself has no endpoint and is never claimed |
| `109:118` | Student · Interactive lesson | `/courses/lessons` | `frontend/src/pages/student/StudentInteractiveLesson.tsx` | — | Lesson content has no endpoint; the lesson panels are neutral |
| `140:128` | Student · Multimedia lesson | `/courses/lessons/multimedia` | `frontend/src/pages/student/StudentMultimediaLesson.tsx` | — | Multimedia assets have no endpoint; the player panels are neutral |
| `140:254` | Student · Practice feedback | `/courses/practice/feedback` | `frontend/src/pages/student/StudentPracticeFeedback.tsx` | — | No practice or feedback endpoint; the feedback panels are neutral |
| `140:380` | Student · Module complete | `/courses/modules/complete` | `frontend/src/pages/student/StudentModuleComplete.tsx` | `GET /api/courses`, `GET /api/courses/{id}/modules` | Course and module identity; completion has no endpoint and is never claimed |
| `140:2` | Student · Learning progress | `/courses/progress` | `frontend/src/pages/student/StudentProgress.tsx` | `GET /api/courses`, `GET /api/courses/{id}/modules` | Course and module identity; progress figures have no endpoint |

### Instructor view · Desktop

| Figma node | Frame | Route | Source file | Backend source | Records shown |
| --- | --- | --- | --- | --- | --- |
| `109:491` | Instructor · Courses | `/instructor/courses` | `frontend/src/pages/instructor/InstructorCourses.tsx` | `GET /api/courses` | Course code, title, units, status |
| `109:714` | Instructor · Course modules | `/instructor/courses/modules` | `frontend/src/pages/instructor/InstructorModules.jsx` | Course and module APIs | Modules and activities managed directly within a course |
| `109:156` | Instructor · Create course | `/instructor/courses/new` | `frontend/src/pages/instructor/InstructorCreateCourse.tsx` | `POST /api/courses` | A created course, only after the confirmed endpoint returns 201 |
| `109:194` | Instructor · Lesson editor | `/instructor/lessons/edit` | `frontend/src/pages/instructor/InstructorLessonEditor.tsx` | — | Lesson content has no endpoint; the editor panels are neutral |
| `140:756` | Instructor · Practice editor | `/instructor/practice/edit` | `frontend/src/pages/instructor/InstructorPracticeEditor.tsx` | — | No practice endpoint; the editor panels are neutral |
| `140:881` | Instructor · Publish review | `/instructor/publish/review` | `frontend/src/pages/instructor/InstructorPublishReview.tsx` | `GET /api/courses`, `GET /api/courses/assignments`, `PUT /api/courses/{id}` | Course identity, assignments, and a publish action backed by the confirmed update endpoint |
| `140:506` | Instructor · Course analytics | `/instructor/analytics` | `frontend/src/pages/instructor/InstructorCourseAnalytics.tsx` | — | Analytics have no endpoint; the chart and stat panels are neutral |
| `140:631` | Instructor · Learner progress | `/instructor/progress` | `frontend/src/pages/instructor/InstructorLearnerProgress.tsx` | — | Learner rosters and progress have no endpoint; the table panels are neutral |

### Prototype states · Desktop

| Figma node | Frame | Route | Source file | Backend source | Notes |
| --- | --- | --- | --- | --- | --- |
| `142:3` | Student · Final practice question | `/practice/final-question` | `frontend/src/pages/prototype/PrototypeFinalPractice.tsx` | — | An interaction prototype. No attempt is submitted and no answer is graded. |
| `142:105` | Student · Quick check results | `/practice/quick-check-results` | `frontend/src/pages/prototype/PrototypeQuickCheckResults.tsx` | — | An interaction prototype. No score is recorded. |
| `142:207` | Student · Loops and iteration | `/practice/loops` | `frontend/src/pages/prototype/PrototypeLoopsIteration.tsx` | — | An interaction prototype. Nothing is executed against a backend. |
| `142:387` | Student · Enrollment confirmed | `/enrollment/confirmed` | `frontend/src/pages/prototype/PrototypeEnrollmentConfirmed.tsx` | — | An interaction prototype. No enrolment happened. |

### Overlays

| Figma node | Frame | Source file | Owning screen | Notes |
| --- | --- | --- | --- | --- |
| `174:1469` | Overlay · Form validation | `frontend/src/components/overlays/FormValidationOverlay.tsx` | Instructor · Create course (`/instructor/courses/new`) | The dialog's title and message are supplied by the owning form, so it names that form's required fields instead of a generic notice. |
| `174:1478` | Overlay · Confirm logout | `frontend/src/components/overlays/ConfirmLogoutDialog.jsx` | Student and Instructor Account Profile (`/account-profile`, `/account/instructor-profile`) | Logging out clears the current tab's session before returning to sign-in. |
| `174:1490` | Overlay · Select an option | `frontend/src/components/overlays/SelectOptionOverlay.tsx` | Student · Enroll course (`/courses/enroll`) | The options are the courses `GET /api/courses` returned; the frame's four placeholder options are supplied by the caller, never invented inside the component. |

All three overlays are also rendered together on `frontend/src/pages/overlays/OverlayPreview.tsx` (route `/overlays`) so a reviewer can inspect each one in isolation. Each is a keyboard-accessible `role="dialog"` with `aria-modal="true"`, an accessible name, focus moved into the layer on open, Escape to dismiss, and backdrop dismissal.

The frames' composition is reproduced exactly: the form-validation panel carries the `CHECK THE FORM` label, the title, a 120px explanation panel and the `BACK TO FORM` button; the logout panel carries the `YOUR ACCOUNT` label, the title, the explanation, the `STAY SIGNED IN` / `LOG OUT` pair and the preview-session note; the picker carries the title, the helper line, the option stack and the `CANCEL` button. The extra `Close` link that an earlier draft added below each panel was removed so the panels match the frames; dismissal is still available through Escape, the backdrop, and each panel's own primary action.

## Shared components and current caveats

- `frontend/src/components/ui/Navbar.tsx` and `SiteFooter.tsx` are shared across auth/account views. Login work aligned their desktop frame contribution to the Figma login composition. The navbar now accepts `activePath` (override the highlighted nav item for screens that belong to another flow, e.g. the role screen in the sign-in flow) and `accountPath` (destination of the `MY ACCOUNT` item); the `MY ACCOUNT` item renders `aria-current="page"` and its full-width gold indicator only while it is the active route, so it stays marked on nested account screens such as `/account-profile/edit`.
- `frontend/src/components/ui/SiteFooter.tsx` accepts `accountLabel` and `accountPath`; signed-out pages keep the `Log in` item while signed-in account screens show `My account`, matching frames `92:49` and `174:450`.
- `frontend/src/components/account/AccountSidebar.tsx` is the shared account navigation sidebar (ACCOUNT OVERVIEW / EDIT PROFILE / PASSWORD & SECURITY / HELP & SUPPORT) with the active section marked `aria-current="page"`.
- `frontend/src/lib/backendAdapter.js` owns session storage, bearer headers, and the API operations currently connected to screens. Password-reset emails, quiz submissions, code submissions, and email verification remain unconnected.
- `frontend/src/components/overlays/` holds the three reusable overlay components. Each takes its copy from props rather than hardcoding sample content, so the same component can serve any owning screen without presenting invented records.
- `frontend/tests/support/viewport.ts` is the shared responsive helper. `assertNoOverflow(page)` waits for `document.fonts.ready` before measuring, because the Google Fonts stylesheet uses `display=swap`: measuring during the font swap reports a transient overflow that is not present in the settled layout.
- `frontend/scripts/capture-screenshots.mjs` (`npm run screenshots`) captures one desktop screenshot per implemented frame into `frontend/docs/screenshots/`, including the three overlays. It expects the dev server on `http://127.0.0.1:5173` and fails the run if any screen logs a console or page error.
- Registration uses blank controlled values, validates password confirmation, posts only confirmed `StudentRequest` fields, maps backend validation/duplicate errors, and reports profile creation only after HTTP 201. Course and phone are omitted because the backend cannot persist them. Successful creation offers a sign-in link.
- Every route in `frontend/src/App.tsx` now resolves to an implemented screen, and a catch-all `*` renders `frontend/src/pages/NotFound.tsx`, so a mistyped or stale address lands on a designed screen instead of a blank page. The navbar and footer `COURSES` item points at `/courses`, the student catalogue.
- Motion: the shared utility classes are `animate-page-fade` (page wrapper), `animate-fade-in-up` (main card), plus `animate-fade-in`, `animate-slide-down`, and `animate-lift-up`. `frontend/src/index.css` disables every animation under `prefers-reduced-motion: reduce`, which is also what makes the geometry assertions in the browser suite stable — the suite emulates reduced motion before measuring.
- Line height: headings and body copy that can wrap use a normal leading (`leading-[1.5]` or `leading-[1.35]`). `leading-[0]` was removed from the course-card titles and the lesson sidebars because a wrapped line under zero leading is drawn on top of the previous line — the course title "Sample course for UI testing" and the lesson sidebar labels were visibly overlapping before the fix.
- Lint status: `npm run lint` is clean. The long-standing `react(set-state-in-effect)` warning in `frontend/src/pages/AccountProfile.tsx` was removed by loading the profile through a promise callback (`loadProfile().then(onFulfilled, onRejected)`) instead of setting state on the effect's synchronous path.

## Verification checklist for each screen

1. Inspect the exact Figma node using design context with screenshot; record target geometry, content, font/color tokens, and every visible asset/control.
2. Inspect existing components/tokens and the backend-only branch contract before editing. Record any backend gap explicitly.
3. Add a focused test for each changed behavior before production code when test infrastructure is available. Otherwise document the manual browser steps and add the minimal reusable browser-test setup as part of the screen's work.
4. Implement the desktop composition to Figma and adapt responsibly to tablet/mobile widths without horizontal overflow.
5. Verify field validation, accessible names/state, keyboard operation, error/loading/empty/success/disconnected states, and reduced motion.
6. Run `npm run build` and `npm run lint` from `frontend/`; report warnings rather than claiming a clean lint run.
7. Capture browser evidence at the Figma desktop viewport and check at responsive breakpoints. Do not move to the next screen until the current screen's checklist is complete.
8. Update this file with files changed, contract used, verification outputs, and remaining blockers.

## Latest verification snapshot

- Date: 2026-11-27.
- `npm run build`: passed (exit 0) after the student, instructor, prototype, overlay-attachment, and line-height work. The only output beyond "built" is Vite's advisory that a chunk exceeds 500 kB after minification — a bundle-size note, not an error.
- `npm run lint`: clean, exit 0, no warnings. Former `react(set-state-in-effect)` warnings in account profile and student course screens were resolved by deriving displayed state from fetched data.
- `npm run test:e2e -- --reporter=line`: 180/180 browser tests passed — 7 Registration, 5 Login, 5 Password Recovery, 5 Choose your role, 6 Instructor Account Profile, 8 Student Account Profile, 10 Edit profile, 11 Security, 7 Pricing, 8 Help and support, 15 recovery-flow, 4 routing, 18 student-view, 41 instructor-view, 34 prototype-overlays.
- `npm run test:e2e:disconnected -- --reporter=line`: 10/10 passed against a server started without the local profile fixture (`playwright.disconnected.config.ts`, port 5181) — the contract-state cases for screens whose backend endpoints are missing (3 Edit profile, 3 Security, 4 recovery flow).
- Responsive sweep: all 39 routes were measured at 320, 390 and 768px with a throwaway diagnostic that enumerated every element wider than the viewport; all of them now report `document.documentElement.scrollWidth === innerWidth`. The nine viewport cases in each of the three new specs assert this through the shared `frontend/tests/support/viewport.ts` helper.
- `npm run screenshots`: captured one 1440 × 1220 screenshot per implemented frame into `frontend/docs/screenshots/` (26 new files, named after the Figma node), with zero console or page errors. The run fails the process if any screen logs an error.
- Responsive defects found and fixed in this pass: the navbar logo link overflowed its 210px box by ~5px (now 224px/256px); the navy introduction bands and lesson sidebars used `white-space: pre`, which prevented wrapping at 320px; fixed-width buttons in non-wrapping flex rows could not shrink below their content; course-card titles and lesson sidebar labels used `leading-[0]`, so a wrapped line was drawn on top of the previous line.
- Overlay ownership verified: the account profile opens the logout dialog and returns to `/login` from it; the create-course form opens the validation dialog when required fields are missing; the enrol screen opens the picker and lists the courses the API returned.

### Screenshots on file

| Area | Files |
| --- | --- |
| Public and account | `choose-role-1440x960.png`, `account-profile-1440x1240.png`, `instructor-account-profile-1440x1142.png`, `edit-profile-1440x1220.png`, `security-1440x1220.png` |
| Student screens | `student-courses-109-4-1440x1220.png`, `student-course-subjects-109-42-1440x1220.png`, `student-subject-modules-109-80-1440x1220.png`, `student-enroll-course-109-813-1440x1220.png`, `student-interactive-lesson-109-118-1440x1220.png`, `student-multimedia-lesson-140-128-1440x1220.png`, `student-practice-feedback-140-254-1440x1220.png`, `student-module-complete-140-380-1440x1220.png`, `student-learning-progress-140-2-1440x1220.png` |
| Instructor screens | `instructor-courses-109-491-1440x1220.png`, `instructor-course-subjects-109-620-1440x1220.png`, `instructor-subject-modules-109-714-1440x1220.png`, `instructor-create-course-109-156-1440x1220.png`, `instructor-lesson-editor-109-194-1440x1220.png`, `instructor-practice-editor-140-756-1440x1220.png`, `instructor-publish-review-140-881-1440x1220.png`, `instructor-course-analytics-140-506-1440x1220.png`, `instructor-learner-progress-140-631-1440x1220.png` |
| Prototype states | `prototype-final-practice-142-3-1440x1220.png`, `prototype-quick-check-results-142-105-1440x1220.png`, `prototype-loops-iteration-142-207-1440x1220.png`, `prototype-enrollment-confirmed-142-387-1440x1220.png` |
| Overlays | `overlay-form-validation-174-1469-1440x1220.png`, `overlay-confirm-logout-174-1478-1440x1220.png`, `overlay-select-option-174-1490-1440x1220.png` |

### Remaining blockers

These are backend gaps, not frontend gaps. Each one is a place where the UI reproduces the frame and states plainly that the data is not connected.

| Missing contract | Screens affected |
| --- | --- |
| Authentication and session | Login, Choose your role, both account profiles, and every screen that would need a signed-in identity |
| Current-user endpoint | Account Profile, Edit profile, Security, Instructor Account Profile |
| Password reset and email verification | Forgot password, Reset link sent, Set new password, Password updated, Verify email |
| Email sending | Verify email, Reset link sent, and the support-request flow |
| Support submission | Help and support, Support request sent |
| Course categories | Course categories are not currently part of the course model or catalogue filters |
| Enrollment | Student · Enroll course, Prototype · Enrollment confirmed |
| Lessons, quizzes, and practice | Interactive lesson, Multimedia lesson, Practice feedback, Module complete, Lesson editor, Practice editor, all prototype states |
| Progress and analytics | Student · Learning progress, Instructor · Learner progress, Instructor · Course analytics |
| Learner roster and counts | Instructor · Course analytics, Instructor · Learner progress, course cards' instructor and enrolment lines |

The frontend is ready for each of these: the adapter in `frontend/src/lib/backendAdapter.ts` is the single place where a confirmed endpoint is added, and each screen already binds its data to that adapter or to an explicit neutral state.

