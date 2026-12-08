# Frontend UI/UX Improvement Plan

**Project:** AktiboLMS  
**Author:** Claude Code (with user input)  
**Date:** 2026-12-08  
**Status:** Draft — awaiting user approval before any code is written  
**Approach:** A — Polish & tighten (chosen by user)

---

## 1. Intent and why

The user finds the AktiboLMS frontend "too generic, too cluttered, and too static." An exhaustive UI/UX audit was completed across student, instructor, overlay, lib, and auth pages (6 parallel audit agents + manual reads of LandingPage, StudentCourses, StudentInteractiveLesson, InstructorModules, CodeActivity, QuickCheck, MonacoCodeEditor). The audit confirmed all three complaints:

- **Generic:** false affordances (HelpSupport SEND REQUEST that never submits), dead-end navigation (RESUME LEARNING → bare `/courses/lessons`), placeholder text ("—" metrics, "No data" sections), mislabeled CTAs (ENROLL COURSE focuses the search input instead of enrolling).
- **Cluttered:** crowded toolbars (4-action publish header on InstructorPublishReview), duplicate info (ALL COURSES pill + summary line on InstructorCourses), narrow competing columns (StudentModules module card right column), ad-hoc arbitrary-value styles bypassing the token system on every page.
- **Static:** no-op buttons (CONTINUE LEARNING with no handler), hardcoded placeholder metrics, placeholder-only instructor screens (PublishReview, PracticeEditor, CourseAnalytics), instant empty↔loaded transitions with no skeletons or motion.

This design doc converts the audit into a prioritized, concrete improvement plan and defines what gets built in each phase. No code is written until the user approves this doc (HARD-GATE from the brainstorming skill).

---

## 2. Goals, non-goals, anti-goals

### Goals
1. **Token-first UI:** every color, spacing, typography, border-radius value comes from the design token system in `tailwind.config.js` / `index.css`; no arbitrary `text-[*]`, `h-[*]`, `border-[#...]`, `bg-[#...]` values.
2. **No dead affordances:** every button/link/control either works, is disabled with a clear reason, or is hidden. No placeholder-only screens or non-functional CTAs.
3. **Accessibility at WCAG AA:** 4.5:1 contrast for normal text (especially 10–14px gray), 44px touch targets, focus-visible rings, skip-to-content link, ARIA roles/labels/`aria-describedby`, keyboard-operable links/cards/dialogs.
4. **Motion that respects the user:** entrance/exit transitions, skeletons, stat micro-motion, staggered reveals, all gated by `prefers-reduced-motion`; no instant unmount of dialogs/toasts.
5. **A shared component library:** Select, EmptyState, StatTile, Toast, ConfirmDialog, focus-trap dialog primitive, skeletons, field-validation Input, password Input — so screens stop hand-rolling inconsistent UI.
6. **Measurable verification:** `npm run build` green, `npm run lint` (oxlint) clean, Playwright suite green, contrast checks passed, keyboard operability verified, Figma parity review approved.

### Non-goals
- Backend changes beyond adapter-wrapper fixes that unblock frontend states (support-request/password-reset endpoints remain backend-owned).
- i18n / translation.
- Rebranding or new color palette (reuse AKTIF navy/gold + existing token roles).
- New Figma design work (Figma parity against existing file `pbwH8HfRI2LyN2nJI9IKID`).
- Chart library evaluation beyond picking one for analytics stat tiles.

### Anti-goals (what would make this effort a failure even if it "technically works")
- Shipping a "prettier" skin that still has false affordances or dead ends.
- Motion that cannot be reduced or that blocks keyboard/screen-reader users.
- Inconsistency between screens using the same shared component.
- Build or lint regressions.

---

## 3. Constraints

- Stack: React 18 + Vite + Tailwind CSS; lint via oxlint; tests via Playwright.
- Frontend-only branch (Spring Boot 4.1.2 / PostgreSQL / Supabase backend exists but is out of scope).
- Figma parity rule: match Figma file `pbwH8HfRI2LyN2nJI9IKID`; no aesthetic deviation beyond token-driven polish.
- Existing token scale in `tailwind.config.js` / `index.css` (colors, fonts Inter/Lexend Exa/Castoro Titling, type scale xs–14xl, borderRadius sm–7xl, fixed heights nav 104px / brand 56px / btn 48px).
- Approach A (Polish & tighten) is the chosen strategy — refine what exists rather than redesign from scratch.
- No git repository at the AktiboLMS level (`.gitignore` exists but no `.git`); work is read-only-exploration until implementation begins.
- Secrets: never commit `.env`, `credentials.json`, JWT_SECRET, or test credentials.

---

## 4. Current-state summary (audit findings)

Full details live in the audit synthesis. Grouped by category:

### Generic (false affordances, dead ends, placeholder text)
| File:lines | Issue |
|---|---|
| `StudentModules.jsx:70-75` | `lessonStatus='error'` never rendered — stale/empty list, no retry. |
| `StudentModules.jsx:106-110` | RESUME LEARNING → bare `/courses/lessons`, dead end. |
| `StudentModules.jsx:226-242` | "No modules published yet" empty state, no action. |
| `StudentEnrollCourse.jsx:133-141` | ENROLL COURSE button focuses search input via `document.getElementById`. |
| `StudentEnrollCourse.jsx:107-110` | Generic enrolment error; `fieldErrors` never surfaced inline. |
| `StudentProgress.jsx:106,135-165` | Error renders zero-stat tiles + alert, no retry. |
| `StudentProgress.jsx:62-69` | CONTINUE LEARNING has no `onClick`. |
| `StudentProgress.jsx:109-132` | 3 of 4 stat tiles hardcode "—". |
| `InstructorCreateCourse.jsx:174-182` | Units coerces invalid input to `0` via `|| 0`. |
| `InstructorCreateCourse.jsx:199-204` | Status offers PUBLISHED/ARCHIVED at creation. |
| `InstructorCreateCourse.jsx` (whole) | No dirty-form guard. |
| `InstructorCourses.jsx:92-114` | Publish submits whole course; no confirmation; banner non-dismissible. |
| `InstructorCourses.jsx:50-70` | `Promise.all` per-course module fetches; counts trickle in. |
| `InstructorCourseAnalytics.jsx:18-42` | Missing courseId → silent empty state. |
| `InstructorCourseAnalytics.jsx:132-151` | "Average progress" shows module-completion count. |
| `HelpSupport.jsx:55-71` | SEND REQUEST always fails; no support-request endpoint. |
| `OverlayPreview.jsx:21-35` | `getCourses()` on mount, no loading flag; "No options" while loading. |
| `OverlayPreview.jsx:83-93` | onLogout/onSelect are no-ops that only close. |
| `NotFound.jsx:11-62` | No document title; only HOME/HELP links; dead end. |
| `backendAdapter.js:96-98` | JSON parse errors swallowed (`payload = null`). |
| `backendAdapter.js:453-468,...` | Student endpoints append `?studentId=''` instead of 401-gating. |
| `backendAdapter.js:55-57` | logout clears sessionStorage only, no revocation. |
| `backendAdapter.js` (file-wide) | No support-request / password-reset endpoints. |
| `lessonMedia.js:3-43` | No distinction invalid vs unsupported vs null. |
| `lessonMedia.js:8-10` | Any URL accepted as IMAGE → broken image. |

### Cluttered (crowded, duplicate, ragged)
| File:lines | Issue |
|---|---|
| `StudentModules.jsx:268-329` | Module card right column packs status + badge + every lesson pill into 260px. |
| `StudentEnrollCourse.jsx:225-240` | Search row crams input card beside helper text. |
| `StudentEnrollCourse.jsx:297,320` | Hardcoded `bg-[#fdf3e3]` lesson-pill bg. |
| `InstructorPublishReview.jsx:35-69` | 4-action toolbar crowds header; primary = secondary weight. |
| `InstructorCreateCourse.jsx:108-111,273-278` | Two overlapping error surfaces (banner + overlay). |
| `InstructorCreateCourse.jsx:253-269` | Cancel matches primary Create button weight. |
| `InstructorCourses.jsx:145-150,226-231` | ALL COURSES pill duplicates summary line. |
| `InstructorCourses.jsx:214-221` | "Most units" low-utility sort option. |
| `InstructorCourses.jsx:282-330` | Ragged action rows under line-clamp-3 descriptions. |
| `AccountSidebar.jsx:28` | Rigid `lg:h-[748px] lg:w-[288px]`; no scroll boundary. |
| `FormValidationOverlay.jsx:74` | BACK TO FORM `w-[556px]` inside `w-[620px]` dialog. |

### Static (hardcoded, no-op, empty shells)
| File:lines | Issue |
|---|---|
| `StudentModules.jsx:201-203` | Summary card hardcodes "—" metric. |
| `StudentProgress.jsx:135-149,151-165` | Module completion / RECENT ACTIVITY are descriptive sentences only. |
| `InstructorPublishReview.jsx:71-115` | Entire page placeholder; PUBLISH no handler; no course context. |
| `InstructorPublishReview.jsx:93-115` | Learner preview / publishing summary = static "no data". |
| `InstructorPracticeEditor.jsx:35-58` | SAVE/PREVIEW/BACK have no handlers. |
| `InstructorPracticeEditor.jsx:99-121` | Prompt/answer/feedback panels are static shells. |
| `InstructorCourseAnalytics.jsx:125-232` | 4 of 5 sections empty ("No data", etc.). |
| `HelpSupport.jsx:77-234` | Fixed `lg:h-[748px]` sections; `min-h-[244px]` answer card. |
| `NotFound.jsx:17` | `min-h-[480px]` fixed card height. |
| `ConfirmLogoutDialog.jsx:35-86` | Instant unmount; no exit animation. |

### Accessibility (WCAG AA violations)
| File:lines | Issue |
|---|---|
| `StudentModules.jsx:136` | `text-[#d1d8ee]` on `bg-surface-light` ≈ 1.3:1 (fails 4.5:1). |
| `StudentModules.jsx:297,320` | `aria-disabled` on `<Link>` without `tabIndex={-1}`. |
| `StudentEnrollCourse.jsx:144` | Same ≈1.3:1 contrast failure on hero description. |
| `StudentEnrollCourse.jsx:154-160` | Status flips role between "status"/"alert". |
| `StudentProgress.jsx:81-104` | Tabs without `tablist`/`tab`/`aria-selected`. |
| `LessonMedia.jsx:8` | Invalid-media uses `role='status'` instead of error role. |
| `LessonMedia.jsx:16-21` | Images without width/height/sizes; no caption. |
| `LessonMedia.jsx:27-37` | YouTube/Vimeo iframes lack `sandbox`. |
| `LessonMedia.jsx:40-46` | `<video>` no `<track>`, no poster, bare fallback link. |
| `InstructorCreateCourse.jsx:212-250` | Conditional input reorders focus; hint not `aria-describedby`. |
| `AccountSidebar.jsx:50-56` | Guidance card no heading/`aria-label`. |
| `HelpSupport.jsx:156-213` | Required inputs lack `required`/`aria-required`; no `aria-invalid`/focus move. |
| `HelpSupport.jsx:74-88` | 10px kickers/labels, 13px body — below comfortable reading size. |
| All overlays | No focus trap; no focus restoration on close; no `aria-describedby` on description. |
| All pages | No skip-to-content; small gray text unverified at 10–14px. |

### Consistency (arbitrary styles, hand-rolled UI)
| File:lines | Issue |
|---|---|
| `StudentModules.jsx:117-133,...` | Arbitrary `text-[12px]/[13px]/[15px]/[21px]/[26px]/[32px]`. |
| `StudentEnrollCourse.jsx:123-133,...` | Arbitrary `text-[12px]/[14px]/[20px]/[34px]/[40px]`. |
| `StudentProgress.jsx:52-73,115-129` | Arbitrary `text-[11px]/[13px]/[20px]/[26px]/[32px]`. |
| `StudentModules.jsx:146-148 vs 137-139` | Module pill counts all; line below counts published. |
| `StudentEnrollCourse.jsx:188,308,344` | Selection tracked by courseTitle string (duplicates break). |
| `StudentEnrollCourse.jsx:179-187` | Raw password input instead of shared Input. |
| `StudentProgress.jsx:108-164` | Hand-rolled cards although Card exists and is unused. |
| `StudentEnrollCourse.jsx:319` | Hardcoded `bg-[#e9f5ef] text-[#236543]` status pill. |
| `CodeEditor.jsx:68-69` | Hardcoded editor colors outside tokens. |
| `InstructorCourses.jsx:176-189` | Filter omits ARCHIVED though COURSE_STATUS defines it. |
| `InstructorCourseAnalytics.jsx:138-148` | Mixed "…" vs "—" placeholders. |
| `InstructorCourseAnalytics.jsx:46` | `activePath` won't highlight on query-string routes. |
| Instructor pages ×4 | SiteFooter missing `accountLabel`/`accountPath`. |
| `InstructorPracticeEditor.jsx:35-82` | Inline arbitrary styles instead of shared Button. |
| All instructor pages | Ad-hoc `text-[*]`, `h-[*]`, `border-[#dee4ee]`, `bg-[#fff4cd]`, `lg:px-[72px]`. |
| `OverlayPreview.jsx:39` | Hardcoded `activePath='/courses'`. |
| `NotFound.jsx:12` | `activePath=''` empty string. |
| `AccountSidebar.jsx:3-47` | Hardcoded routes risk mismatch with Navbar. |

### Component gaps
1. Shared **Select** component (StudentModules course switcher is hand-rolled).
2. Shared **EmptyState** component with actionable next step.
3. Shared **StatTile** / metric card component.
4. **Retry affordance** pattern for failed module/lesson/course fetches.
5. **Skip-to-content** link and document-title management.
6. **Toast / notification** component.
7. **Confirm dialog** component.
8. **Focus-trap dialog primitive** (all three overlays lack containment/restoration).
9. **Skeleton / loading placeholder** states.
10. **Field-level form validation UI** (`aria-describedby` error text).
11. **Password input** built on shared Input (`autoComplete='new-password'`).
12. Course-context selector/search for publish review.
13. Analytics data components (progress list, chart, activity feed).
14. **Editor consolidation** (textarea CodeEditor vs MonacoCodeEditor overlap).
15. Support-request and password-reset adapter endpoints.
16. Unified loading-placeholder convention (pages mix "…" and "—").
17. AccountSidebar route centralization + sign-out action.

### Motion gaps
1. Toast appear/dismiss motion.
2. Dialog entrance/exit animations (instant mount/unmount).
3. Focus return to trigger on dialog close; focus containment while open.
4. Dismissal animations for errors, enrolment form, invalid-media state.
5. Loading skeletons instead of instant empty↔loaded.
6. Staggered reveal extended past `nth-child(6)`.
7. Motion in stat tiles and progress indicators.
8. Page-transition exit animation on navigation (entrance only today).
9. `prefers-reduced-motion` safeguard for `animate-page-fade`/`animate-slide-down`.
10. Collapse/exit animation for filters panel (InstructorCourses).
11. Disabled/loading micro-interactions beyond label swaps.
12. Empty-state spot illustration animation.

### Top-priority screens (in order)
1. **StudentModules.jsx** — primary student destination; contrast failure, empty-state flash, no error/retry, cluttered cards, dead-end resume.
2. **StudentEnrollCourse.jsx** — enrolment conversion; mislabeled CTA, course-title bugs, raw password input, no field errors.
3. **StudentProgress.jsx** — learner motivation; non-functional tabs, placeholder tiles, no-op continue button, mixed error state.
4. **InstructorCourses.jsx** — instructor home; jittery async counts, redundant counts, non-dismissible banner, ragged rows.
5. **HelpSupport.jsx** — trust-critical; false-affordance SEND REQUEST, inaccessible validation, rigid heights.
6. **Dialog overlays** (ConfirmLogoutDialog, FormValidationOverlay, SelectOptionOverlay) — site-wide; no focus traps, missing `aria-describedby`, instant unmount.
7. **InstructorPublishReview.jsx** — entirely non-functional placeholder.
8. **InstructorPracticeEditor.jsx** — static shell; dead save/preview affordances.
9. **InstructorCourseAnalytics.jsx** — mostly empty sections; label/value mismatch.
10. **NotFound.jsx** — dead end; no title, no search/suggestions.
11. **AccountSidebar.jsx** — rigid dimensions, hardcoded routes, no sign-out.

---

## 5. Design principles

1. **One system, one section per screen.** Reuse shared components; every visible element earns its place (Hick's Law / aesthetic-minimalist).
2. **Token-first values.** No arbitrary `text-[*]`, `h-[*]`, `border-[#...]`, `bg-[#...]`; add missing sizes/colors to `tailwind.config.js` / `index.css` rather than inline values.
3. **Clear primary/secondary action hierarchy.** The primary action is visually dominant; cancellation/secondary actions are de-emphasized (Von Restorff).
4. **Motion that respects `prefers-reduced-motion`.** Entrance/exit motion, skeletons, toasts all reducible; no motion that blocks keyboard/screen-reader users.
5. **No dead affordances.** Every control works, is disabled with reason, or is hidden. Empty states always include an actionable next step.
6. **Keyboard-first operability.** All interactive elements reachable by Tab, focus rings visible, focus restored on dialog close, focus trapped inside dialogs.

---

## 6. Approaches considered and chosen approach

### A. Dialog primitive: headless dialog vs custom focus trap
- **Headless dialog primitive (Radix Dialog via shadcn/ui pattern):** Robust focus containment, focus restoration, `aria-describedby`, exit animation out of the box; small dependency addition.
- **Custom focus trap:** More code to maintain, easy to get wrong (Tab escape, focus restoration).
- **Chosen:** Headless dialog primitive pattern applied to ConfirmLogoutDialog, FormValidationOverlay, SelectOptionOverlay. Keeps behavior consistent and reduces custom focus-trap code.

### B. Error surface: single error surface vs banner + overlay
- **Banner + overlay (current):** Two overlapping surfaces on InstructorCreateCourse; generic messages; no field-level errors.
- **Single error surface (toast + inline field errors):** One place for transient messages (toast), field errors inline under inputs (`aria-describedby`), dismissible banner only for page-level errors.
- **Chosen:** Single error surface — Toast component for transient success/errors, inline field validation on forms, dismissible page-level banners.

### C. Editor consolidation: merge editors vs scope CodeEditor read-only
- **Consolidate behind one component:** Reduces duplication but risks breaking instructor authoring + student learning paths differently.
- **Scope CodeEditor to read-only preview; MonacoCodeEditor for editing:** Clear separation of concerns; less risky.
- **Chosen:** Scope CodeEditor to read-only preview; MonacoCodeEditor remains the editing surface. Add syntax highlighting/error indication to Monaco where missing.

### D. Toast system vs inline banners
- **Inline banners only (current):** Non-dismissible, persist until next action, overlap with overlays.
- **Toast system:** Transient, auto-dismiss, positionable, motion-gated; replaces inline banners for transient messages.
- **Chosen:** Toast system for transient success/errors; inline banners retained only for persistent page-level errors with close buttons.

---

## 7. Component library plan

| Component | Purpose | Key spec |
|---|---|---|
| **Select** | Shared select replacing hand-rolled course switcher | Built on shared Input styling; `label`/`error` support; keyboard navigable |
| **EmptyState** | Empty/placeholder with actionable next step | Illustration slot, heading, body, primary action button/link; used by StudentModules, StudentEnrollCourse, NotFound, overlays |
| **StatTile** | Metric card | Label, value (real or "—"), optional delta/trend; consistent placeholder convention ("—" not mixed with "…") |
| **Toast** | Transient success/error | Appear/dismiss motion, auto-dismiss 4–6s, close button, `prefers-reduced-motion` safe, top-right or bottom placement |
| **ConfirmDialog** | Confirm before publish/archive/logout | Focus trap, focus restoration, `aria-describedby`, safe action visually primary, exit animation before unmount |
| **Dialog primitive** | Focus-trap base for overlays | Focus containment, restore focus to trigger on close, entrance/exit motion |
| **Skeleton** | Loading placeholder | Pulse animation, used for module counts, analytics metrics, overlay course fetch |
| **Validation Input** | Field-level invalid state | `aria-invalid`, `aria-describedby` error text, red border + helper text on error |
| **Password Input** | Enrolment code / password | Built on shared Input, `autoComplete='new-password'`, error wiring |

---

## 8. Screen-by-screen remediation plan

Priority order: StudentModules → StudentEnrollCourse → StudentProgress → InstructorCourses → HelpSupport → overlays → instructor placeholder screens → NotFound → AccountSidebar.

### 1. StudentModules.jsx (priority 1)
- Replace `text-[#d1d8ee]` course-info with token color meeting 4.5:1 contrast.
- Add per-course loading flag; set `status='loading'` on course switch; show "Loading modules…" until data arrives (no empty-state flash).
- Render error state (message + retry) when `lessonStatus === 'error'`.
- Hide/disable RESUME LEARNING when no resolvable first lesson or published module.
- Align module counts (pill counts published modules only, matching line below).
- Replace hardcoded "—" summary metric with real computed stat or remove column.
- Add actionable next step to "No modules published yet" empty state (browse catalogue / pick another course).
- Restructure module card: separate lesson actions from module-level metadata; fix narrow 260px right column.
- Map arbitrary `text-[*]` sizes to token scale.
- Add `tabIndex={-1}` when `aria-disabled` on module links (or render non-interactive badge).

### 2. StudentEnrollCourse.jsx (priority 2)
- Relabel hero CTA ("SEARCH COURSES") or wire to enrolment; replace `document.getElementById` with a ref.
- Track course selection by course id/object, not title; fix double-enrolment guard.
- Replace raw password input with shared Input + Label; `autoComplete='new-password'`; wire error messages.
- Surface `fieldErrors` inline under relevant inputs (enrolment code).
- Use stable `aria-live='polite'` region for enrolment outcome (don't flip role on same element).
- Fix `text-[#d1d8ee]` hero description contrast.
- Convert status pill to token classes.
- Add "Clear" action to empty search results.
- Simplify search row to full-width field + helper text beneath.
- Map arbitrary `text-[*]` sizes to token scale.

### 3. StudentProgress.jsx (priority 3)
- Wire OVERVIEW / ACTIVITY HISTORY / QUIZ RESULTS as real tabs (`tablist`/`tab`/`aria-selected`/`tabpanel`) or restyle as plain buttons.
- Remove unsupported static "—" stat tiles or back with real data.
- Wire CONTINUE LEARNING to resumable lesson/course.
- Populate Module completion / RECENT ACTIVITY with real progress records or collapse into honest empty state.
- Render dedicated error state (alert + retry); suppress data sections when error set.
- Adopt shared Card / StatTile instead of hand-rolled cards.
- Map arbitrary `text-[*]` sizes to token scale.

### 4. InstructorCourses.jsx (priority 4)
- Publish only the status field; show dismissible toast confirmation; give error banner a close button.
- Batch module counts in a single endpoint OR show per-card skeleton while counts load (no inline "…").
- Defer module line until loaded or use consistent skeleton.
- Remove duplicate ALL COURSES pill (keep summary line).
- Remove "Most units" sort or replace with "Newest"/"Student count".
- Fix card structure so action rows align; make cards keyboard-operable links.
- Add ARCHIVED to status filter (or remove from COURSE_STATUS).
- Staggered reveal for course list items (extend past `nth-child(6)`).
- Collapse/exit animation for filters panel.

### 5. HelpSupport.jsx (priority 5)
- Wire SEND REQUEST to real support-request endpoint (or disable/hide until one exists); `isSubmitting` disabled state; success message.
- Add `required`/`aria-required` to name/email/message; `aria-invalid` on failing fields; `aria-describedby` error association; move focus to first invalid field on submit.
- Replace fixed `lg:h-[748px]` / `min-h-[244px]` with min-height + content-sized rows.
- Add action link to "Why can't I run an activity?" topic or uniform fallback.
- Raise minimum body size to 12–14px; reserve 10px for decorative kickers only.

### 6. Dialog overlays (site-wide)
- ConfirmLogoutDialog, FormValidationOverlay, SelectOptionOverlay: focus trap + focus restoration to trigger on close; `aria-describedby` on description; exit animation before unmount; safe action visually primary (logout de-emphasized).
- OverlayPreview: loading flag + skeleton; surface fetch errors with retry; wire real handlers or label preview-only; derive `activePath` from route.
- SelectOptionOverlay: key by stable `id`; add selected visual state; confirmation for consequential choices.

### 7. InstructorPublishReview.jsx (entirely placeholder)
- Wire publish handler; add course context picker or redirect-to-create guidance; remove empty shell sections until real data exists.
- Split primary publish from secondary navigation; stack below breakpoint; confirmation dialog before publishing.
- Replace static learner preview / publishing summary with real data or collapse.

### 8. InstructorPracticeEditor.jsx (static shell)
- Wire SAVE QUESTION / PREVIEW QUESTION / BACK handlers or disable/hide until backend exists.
- Replace prompt/answer/feedback panels with real question editor or "Create your first question" CTA.
- Migrate buttons to shared Button component.

### 9. InstructorCourseAnalytics.jsx (mostly empty)
- Validate courseId; redirect to /instructor/courses or show error when absent/invalid.
- Correct "Average progress" label/value mismatch (actual % or relabel).
- Render only sections with available data; add date-range/period controls; actionable empty states.
- Unified placeholder convention ("—" not mixed with "…").
- Fix `activePath` highlight on query-string routes.

### 10. NotFound.jsx (dead end)
- Set document title "Page not found – AktiboLMS".
- Add site search or suggested starting points (not just HOME/HELP).
- Pass valid `activePath` or omit prop.
- Remove fixed `min-h-[480px]`.

### 11. AccountSidebar.jsx
- Replace fixed `lg:h-[748px] lg:w-[288px]` with max-height + overflow handling + responsive width.
- Centralize route definitions; fix path mismatch (overview `/account-profile` vs Navbar `/account/instructor-profile`).
- Add sign-out / account-switching action.
- Add heading/`aria-label` to guidance card.

---

## 9. Motion and animation plan

| Motion | Spec | Reduced-motion behavior |
|---|---|---|
| Page entrance | `animate-page-fade` on roots; respects `prefers-reduced-motion` | Skip or instant |
| Dialog entrance/exit | Fade + scale; exit-before-unmount pattern (keep mounted hidden, then unmount) | Instant show/hide |
| Toast appear/dismiss | Slide-up/fade in; fade out on dismiss/auto-dismiss | Instant |
| Skeletons | Pulse animation on module counts, analytics metrics, overlay course list | Solid placeholder color, no pulse |
| Stagger reveal | Article/course/module lists; stagger extended past `nth-child(6)` | No stagger (all at once) |
| Stat micro-motion | Subtle lift/indicator on stat tiles and progress indicators | None |
| Page transition exit | Fade-out on navigation between routes | Instant |
| Filters panel | Slide-down entrance; collapse/exit animation | Instant expand/collapse |
| Disabled/loading micro-interaction | Label swap + subtle pulse on PUBLISHING…/Creating… | Label swap only |
| Empty-state illustration | Gentle float/scale on spot illustration | Static |

All motion keyed to `prefers-reduced-motion: reduce` → disable animation, keep layout intact.

---

## 10. Accessibility plan

- **Contrast audit:** Verify 4.5:1 for all normal text, especially 10–14px gray text on navy/white surfaces; add missing token colors to `tailwind.config.js` / `index.css` (replace `text-[#d1d8ee]`, `bg-[#fdf3e3]`, `bg-[#e9f5ef] text-[#236543]`, hardcoded editor colors).
- **Skip-to-content link:** Add to all pages; visible on focus.
- **Focus management:** focus-visible rings (gold `ring-border-focus`), focus trap + restoration in dialogs, `tabIndex={-1}` on disabled links, focus moved to first invalid field on form submit.
- **ARIA:** `tablist`/`tab`/`aria-selected`/`tabpanel` on progress tabs; `aria-invalid` + `aria-describedby` on invalid inputs; `aria-describedby` on dialog descriptions; `role='alert'` for invalid-media; `required`/`aria-required` on required fields.
- **Keyboard:** All links/cards/dialogs keyboard-operable; no `document.getElementById` focus hacks (use refs).
- **Media:** width/height/sizes on images; captions/poster on video; sandbox on third-party iframes.
- **Touch targets:** 44px minimum on all interactive elements.

---

## 11. Implementation phases

| Phase | Scope | Verification |
|---|---|---|
| **Phase 0** | Foundations & lint cleanup: add missing token sizes/colors to `tailwind.config.js` / `index.css`; remove arbitrary-value violations found by grep; skip-to-content link; document-title management | `npm run build`, `npm run lint` clean |
| **Phase 1** | Component library: Select, EmptyState, StatTile, Toast, ConfirmDialog, dialog primitive, skeletons, Validation Input, Password Input | Build + lint; component unit checks |
| **Phase 2** | Student screens: StudentModules, StudentEnrollCourse, StudentProgress (per section 8) | Playwright green per screen |
| **Phase 3** | Instructor screens: InstructorCourses, InstructorPublishReview, InstructorPracticeEditor, InstructorCourseAnalytics | Playwright green per screen |
| **Phase 4** | Overlays / account / HelpSupport / NotFound / AccountSidebar | Playwright green; keyboard + contrast verified |
| **Phase 5** | Adapter/data gaps: 401-gating for student endpoints, logout revocation, discriminated lessonMedia results; final polish; Figma parity review | Full Playwright suite; contrast audit sign-off |

Definition of done (per phase and overall): oxlint clean, Playwright green, contrast checks passed, keyboard operability verified, Figma parity review approved.

---

## 12. Backend-adapter and data gaps (frontend-visible)

These are backend-owned but block frontend states; list them here so Phase 5 can coordinate:
- Add support-request endpoint + adapter function (HelpSupport SEND REQUEST).
- Add password-reset endpoint + adapter function (/forgot-password path exists).
- 401-gate `getModuleLessons`/`getLessonContentBlocks`/`getLessonQuizzes` when no session (currently append `?studentId=''`).
- Best-effort token revocation on `logout()` before clearing sessionStorage.
- Preserve HTTP status + raw body when JSON parse fails in `BackendRequestError`.
- `lessonMedia.js`: return discriminated `kind: 'invalid' \| 'unsupported' \| null`; validate image extensions before `kind: 'image'`.

---

## 13. What's left to the builder

Decisions not made in this doc (intentionally deferred):
- Exact copy / microcopy for toasts, empty states, error messages (ux-writing pass).
- Backend endpoint contracts for support-request / password-reset (backend team).
- Chart-library choice for analytics stat tiles / progress charts.
- Per-screen Playwright test files (one per priority screen).
- Figma parity review sign-off (designer) against file `pbwH8HfRI2LyN2nJI9IKID`.

---

## 14. Approval

This design doc is the full written design for a project-sized change. Per the HARD-GATE, nothing gets built until you approve it. On approval, the next step is `superpowers:writing-plans` to produce the implementation plan, then Phase 0 begins.

Please review and approve, or request changes.
