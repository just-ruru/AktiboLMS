# Course Authoring Overhaul — Design Document

**Date:** 2026-12-08
**Repo:** AktiboLMS (frontend: `AktiboLMS/frontend`)
**Author:** Claude Code (implementer), with user-confirmed decisions
**Status:** Draft — pending builder check, then human approval (HARD GATE: nothing gets built until approved)

---

## 1. Intent and why

AktiboLMS is an instructor LMS with a three-level authoring hierarchy: Course → Module → Lesson → Blocks (content blocks + quizzes).

Today all authoring is crammed into one file, `InstructorModules.jsx` (1786 lines, ~84KB). Course creation, module creation, lesson creation, block editing, reordering, publishing, and previewing all share ~20 `useState` hooks, duplicated palettes per module, and a buried lesson-creation form at the bottom of long expanded module cards. Reordering does 2N sequential PUTs. The lesson preview gate is broken (`previewLessonId === Number(selectedLessonId)` renders nothing except on the dropdown-selected lesson). A dead link points at `/instructor/progress`, a student-only route.

The user's request: de-clutter and de-duplicate course/module/lesson authoring; give **lesson creation its own page** separate from module creation; keep a **drag-and-drop block builder** (building blocks: drag a component in, rearrange, type details directly into it); make it **direct and simple, with quality-of-life smoothness and animations**. Research how established lesson sites (Udemy outline→section→lecture per-screen, Moodle activity chooser, block editors) do it and apply those patterns.

## 2. Goals, non-goals, anti-goals

### Goals
- Lesson authoring lives on its own dedicated page (`/instructor/courses/lessons?courseId=X&moduleId=Y&lessonId=Z`).
- Modules page is purely structural: module cards + lesson rows, no block forms buried inside.
- Drag-and-drop block builder with expand-in-place block editing, reorder via grip handle + Move up/down buttons, click-to-add from palette.
- Autosave as you type (~700ms debounce) with Saving/Saved chip per block.
- Smooth animations (FLIP reorder, enter/remove, drop line, chip state), all guarded by `prefers-reduced-motion`.
- No new dependencies (hand-rolled HTML5 DnD + keyboard controls), no backend changes, `npm run build` and `npm run lint` exit 0.
- Accessibility: palette items are real buttons (draggable and clickable), grip handle is a labelled button, Move up/down retained, `aria-live` save chip, modal with Escape close + focus management + `aria-modal`.

### Non-goals
- No backend changes (lesson-scoped manage endpoints already exist).
- No student-facing UI changes (the learner view is untouched except via a shared renderer).
- No file uploads (media stays as URLs in block `content`).
- No quiz editing on the lesson page beyond "add quick check" (quiz authoring stays minimal — prompt + 4 options + correct index + passing score).

### Anti-goals (would make this a failure even if it technically works)
- Reintroducing the "one giant page does everything" anti-pattern.
- 2N serialized PUTs on reorder.
- New npm packages.
- Breaking route changes without redirects.
- Blocking the instructor thread while saving.

## 3. Constraints

- **No new dependencies.** Hand-rolled HTML5 drag-and-drop + keyboard fallback + click-to-add.
- **No backend changes.** All writes use existing adapter functions; lesson-scoped manage reads already exist (`/lessons/{id}/blocks/manage`, `/lessons/{id}/quizzes/manage`).
- **`npm run build` and `npm run lint` must exit 0.**
- **No breaking route changes.** Old routes keep working or redirect.
- **Per-lesson ordering slice** (user-approved): blocks and quizzes share one `sequence_order` namespace per module (backend constraint), so each lesson owns a disjoint slice: `base = lessonId * 1000`, item at lesson-local index `i` → `sequenceOrder = base + i + 1`. UI always displays lesson-local index `1..N`, never raw `sequenceOrder`. If the aligned range collides with occupied orders, shift base up by 1000 until free.
- **Local drafts:** newly dropped blocks are local-only until minimum-valid content exists; first valid autosave persists. No 400 spam, no junk rows.
- **Course details on a different page** (user request this session): course details/editing gets its own page, separate from the course list.

## 4. Approaches considered

### A. Keep everything on one page (status quo)
- **Pros:** Zero new files, zero routing changes.
- **Cons:** Exactly the mess the user complained about. 1786-line file, duplicated palettes, buried lesson form, 2N reorder PUTs, broken preview gate. Rejected — directly contradicts the request.

### B. Lesson editor as a modal on the modules page
- **Pros:** Less routing; stays in context of the module.
- **Cons:** Doesn't give lesson creation "its own page"; modal cramps the block canvas; harder to deep-link/share a lesson URL; preview and back navigation feel nested. Rejected.

### C. Dedicated lesson editor page (chosen)
- **Pros:** Matches Udemy's per-screen lecture model and the user's explicit request ("its own page"). Full canvas real estate for the block builder. Clean breadcrumb navigation. Deep-linkable. Modules page becomes purely structural.
- **Cons:** More files to create; navigation between module and lesson pages needed.
- **Decision:** Chosen. The user confirmed this direction; three sub-questions were all answered "Recommended" (autosave, expand-in-place, per-lesson slice ordering).

## 5. Route map (final)

```
GET  /instructor/courses                          InstructorCourses      — course list + course cards
GET  /instructor/courses/new                      InstructorCreateCourse — short course form → modules page
GET  /instructor/courses/:courseId                InstructorCourseDetails — NEW: course details / edit page
GET  /instructor/courses/modules?courseId=X       InstructorModules      — modules + lessons structure only
GET  /instructor/courses/lessons                  InstructorLessonEditor — NEW: dedicated block builder page (?courseId=&moduleId=&lessonId=)
GET  /instructor/courses/subjects                 → redirect /instructor/courses
GET  /instructor/courses/modules                  → redirect ?courseId= (legacy compat)
```

- Old `/instructor/courses/modules` (no query) redirects to `?courseId=` of the most recently created/selected course, or to the course list if none.
- `InstructorCreateCourse` on success navigates to `/instructor/courses/modules?courseId={id}` if create returns an id, else `/instructor/courses`.

## 6. Target file map

| File | Action | Purpose |
|------|--------|---------|
| `frontend/src/pages/instructor/InstructorCreateCourse.jsx` | rewrite | Shorter course form: Basics / Access & progression; drop ARCHIVED from new-course status; `units` relabeled with helper text, default 1; navigate to modules page on create |
| `frontend/src/pages/instructor/InstructorModules.jsx` | rewrite | Purely structural: module cards + lesson rows; inline rename, publish chip, archive-with-confirm, Add lesson; no block forms |
| `frontend/src/pages/instructor/InstructorCourseDetails.jsx` | new | Course details / edit page: title, description, units, status, enrollment settings, modules sequential; publish/archive actions; back to list |
| `frontend/src/pages/instructor/InstructorLessonEditor.jsx` | new | Dedicated block builder page: header (breadcrumb, title/description inline-editable autosaved, access override, publish toggle, aggregate save chip, Preview, Back to module), canvas |
| `frontend/src/components/instructor/BlockPalette.jsx` | new | Purpose-grouped content picker (Moodle activity chooser pattern): TEXT/IMAGE/VIDEO/CODE blocks + QUIZ, real buttons, draggable + click-to-add |
| `frontend/src/components/instructor/BlockCanvas.jsx` | new | Ordered list of blocks; grip handle reorder with insertion indicator (FLIP); Move up/down buttons; delete per block |
| `frontend/src/components/instructor/BlockCard.jsx` | new | One block: collapsed (grip, index badge, type icon, title, publish chip, drag handle) + expanded-in-place field set |
| `frontend/src/components/instructor/BlockEditors.jsx` | new | Field sets per block type: text (title + body), image (URL + alt), video (URL), code (title + language + code + expected output), quiz (prompt + 4 options + correct index + passing score) |
| `frontend/src/components/instructor/ModuleCard.jsx` | new | One module: grip, index, inline rename, publish chip, lesson count, Add lesson, publish, archive-with-confirm |
| `frontend/src/components/instructor/LessonRow.jsx` | new | One lesson row: grip, index, inline rename, publish chip toggle, Open (→ lesson editor), Delete |
| `frontend/src/components/instructor/Modal.jsx` | new | Reusable dialog modelled on `ConfirmLogoutDialog`: Escape close, focus management, backdrop click-to-close, `aria-modal` |
| `frontend/src/components/lesson/LessonContent.jsx` | new | Shared renderer used by BOTH the student page and the instructor preview (blocks + quizzes merged, sorted by sequenceOrder) |
| `frontend/src/lib/lessonBlocks.js` | new | Block registry, ordering helpers (per-lesson slice), merge helpers for blocks+quizzes |
| `frontend/src/lib/useAutosave.js` | new | Debounced (~700ms) autosave hook with dirty/saving/saved/error state per item |
| `frontend/src/App.jsx` | edit | Add course details route + lesson editor route |
| `frontend/src/index.css` | edit | New keyframes (`block-enter`, `block-remove`, `drop-line`, `canvas-shimmer`, `chip-state`) + reduced-motion entries |
| `frontend/tests/interactive-lessons.spec.js` | update | New route + selectors |
| `frontend/tests/live-e2e.spec.js` | update | New route (`/instructor/courses/lessons?...`) |

## 7. Key design decisions (already user-confirmed)

1. **Save model → Autosave as you type.** Each block saves ~700ms after typing stops, with a "Saving…/Saved" chip in the block header. Aggregate chip in the lesson editor header.
2. **Block editing → Expand in place.** Clicking a block grows it in the canvas and reveals its fields; the grip handle stays outside the editor.
3. **Order space → Per-lesson slice keyed to lesson id.** Pure frontend, no backend change. Raw order numbers are an internal storage detail; the UI shows 1..N.
4. **Reorder → Two-phase renumber, parallelized.** Phase 1 moves both blocks and quizzes of the lesson to a free temp range strictly above the final range; phase 2 assigns final `base + i + 1`. Each phase uses `Promise.all` → 2 round-trips instead of 2N.
5. **Course details → separate page.** New `InstructorCourseDetails` page at `/instructor/courses/:courseId`, separate from the course list.

## 8. What's left to the builder

- Exact autosave debounce ms (proposed 700; tunable).
- Whether archive shows a confirmation modal or inline toggle (proposed: modal with confirm).
- Specific animation durations/easings (proposed: ~180ms FLIP, `cubic-bezier(0.2, 0.7, 0.2, 1)`).
- Whether the course-details page also lists modules inline or just links to the modules page (proposed: summary + link).

## 9. Research anchors (cited in the doc)

- [Moodle activity chooser](https://docs.moodle.org/en/Activity_chooser) — purpose-grouped content picker → `BlockPalette`.
- [Udemy — Outline your course](https://teach.udemy.com/course-creation/outline-your-course/) — outline → section → lecture, each a separate screen → dedicated lesson page.
- [Udemy — Planning your course](https://teach.udemy.com/course-creation/)
- [Moodle — Add Activity To Course](https://docs.moodle.org/22/en/Add_Activity_To_Course)
- [Moodle — Edit course content (LSE guide)](https://lse.atlassian.net/wiki/spaces/MG/pages/48038038/Edit+course+content)

## 10. Approval

This design doc is ready for builder check, then requires explicit human approval before any product code is written. Per the brainstorming skill HARD GATE: nothing gets built (product code, scaffolding, new dependencies, implementation skill) until approved.
