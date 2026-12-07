# Lesson Creation Improvements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve lesson creation in AktiboLMS so content blocks are draggable in the main lesson canvas, sidebar component palette buttons carry icons for easy identification, and content blocks are deleteable from the canvas (blocks via the existing backend DELETE; quizzes via a new backend DELETE endpoint).

**Architecture:** Three layers change independently. Backend (QuizService.delete + QuizController DELETE + QuizAttemptRepository cleanup) deletes a quiz and its attempts. Frontend adapter (backendAdapter.js) exposes deleteModuleContentBlock + deleteModuleQuiz calling existing/new DELETE endpoints. Frontend page (InstructorModules.jsx) adds inline SVG icons to ACTIVITY_PALETTE sidebar buttons and a Delete button per canvas activity with confirm → optimistic remove → backend delete → rollback/refresh on error.

**Tech Stack:** Java 25 + Spring Boot backend; React 19 + Vite frontend; Playwright E2E specs; Maven and npm build tools.

**Spec:** User request — "check the lesson creation part, let's improve the lesson creation the content blocks in each lesson should be able to be draggable when in the main lesson canvas, the sidebar components also should have icons for easy identification. the content blocks in the main canvas should also be deleteable" — implemented entirely within `frontend/src/pages/instructor/InstructorModules.jsx`, `frontend/src/lib/backendAdapter.js`, backend `QuizController.java`/`QuizService.java`/`QuizAttemptRepository.java`, and `frontend/tests/interactive-lessons.spec.js`.

## Global Constraints

- Only lesson-creation/activity-management code changes; course/module/lesson creation flows are unchanged.
- Backend DELETE endpoints require `@PreAuthorize("hasRole('INSTRUCTOR')")`.
- Frontend keeps existing drag-to-reorder (canvas) and palette-to-canvas drag intact.
- Delete requires `window.confirm`, optimistic removal, error rollback/refresh, and disabled state during reorder/save.
- No new npm dependencies; inline SVGs only for palette icons.

## Review Focus

1. Canvas activity items stay draggable after adding Delete buttons — drag handlers must not be disabled by the new button (click vs dragstart separation).
2. Deleting a quiz leaves orphaned `quiz_attempts` rows unless `QuizService.delete` cleans them up via `QuizAttemptRepository`.
3. `window.confirm` must return false to cancel deletion; backend failure must roll back the optimistic removal and show the activity error.
4. Deleting the last activity must leave an empty lesson state ("This lesson is ready for its first activity.") rather than a broken list.
5. Sidebar icons must render in both light and inferred dark usage and must not break the `+` affordance button layout.

---

### Task 1: Backend quiz deletion service and controller

**Files:**
- Modify: `backend/src/main/java/com/aktibolms/backend/service/QuizService.java:1-287` — add `delete(Long courseId, Long moduleId, Long quizId)`.
- Modify: `backend/src/main/java/com/aktibolms/backend/controller/QuizController.java:1-81` — add `DELETE /api/courses/{courseId}/modules/{moduleId}/quizzes/{quizId}`.
- Modify: `backend/src/main/java/com/aktibolms/backend/repository/QuizAttemptRepository.java:1-13` — add `deleteByQuizId(Long quizId)`.

**Interfaces:**
- Consumes: `QuizRepository` (exists by id/module), `QuizAttemptRepository` (find/delete by quiz).
- Produces: `QuizService.delete(courseId, moduleId, quizId): void`; `QuizController.delete(...): ResponseEntity<Map<String,String>>` (200 OK).

- [ ] **Step 1: Write the failing test**

```java
// In QuizService test (existing test class if present, else a new JUnit test)
@Test
void deleteRemovesQuizAndAttempts() {
    // given: quiz id 5 in module 1 has one attempt row
    // when: service.delete(1L, 1L, 5L)
    // then: quizRepository.findById(5L) is empty; attemptRepository.findByQuizId(5L) is empty
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `mvn test -pl backend -Dtest=QuizServiceTest -q` (or the matching quiz test class). Expected: FAIL — `delete` method does not exist / attempts not cleaned.

- [ ] **Step 3: Implement `QuizService.delete`**

Add to `QuizService`:
```java
public void delete(Long courseId, Long moduleId, Long quizId) {
    CourseModule module = moduleRepository.findByIdAndCourseIdAndIsArchivedFalse(moduleId, courseId)
            .orElseThrow(() -> new ResourceNotFoundException("Module not found"));
    Quiz quiz = quizRepository.findById(quizId)
            .filter(value -> value.getModule().getId().equals(moduleId))
            .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));
    attemptRepository.deleteByQuizId(quizId);
    quizRepository.delete(quiz);
}
```

- [ ] **Step 4: Implement `QuizAttemptRepository.deleteByQuizId`**

```java
void deleteByQuizId(Long quizId);
```
(Spring Data derives the delete query.)

- [ ] **Step 5: Implement `QuizController.delete`**

Add mapping:
```java
@DeleteMapping("/api/courses/{courseId}/modules/{moduleId}/quizzes/{quizId}")
@PreAuthorize("hasRole('INSTRUCTOR')")
public ResponseEntity<Map<String, String>> delete(
        @PathVariable Long courseId, @PathVariable Long moduleId, @PathVariable Long quizId) {
    quizService.delete(courseId, moduleId, quizId);
    return ResponseEntity.ok(Map.of("message", "Quiz deleted", "id", quizId.toString()));
}
```

- [ ] **Step 6: Verify backend compiles**

Run: `mvn -q -pl backend compile`. Expected: BUILD SUCCESS.

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/java/com/aktibolms/backend/service/QuizService.java backend/src/main/java/com/aktibolms/backend/controller/QuizController.java backend/src/main/java/com/aktibolms/backend/repository/QuizAttemptRepository.java
git commit -m "feat(backend): add quiz deletion with attempt cleanup"
```

---

### Task 2: Frontend adapter delete functions

**Files:**
- Modify: `frontend/src/lib/backendAdapter.js:1041-1105` — add `deleteModuleContentBlock` and `deleteModuleQuiz`; export both in the `backend` object.

**Interfaces:**
- Consumes: existing `sendRequest` helper, `BackendRequestError`.
- Produces:
  - `deleteModuleContentBlock(courseId, moduleId, blockId): Promise<void>` → `DELETE /api/courses/{courseId}/modules/{moduleId}/blocks/{blockId}`
  - `deleteModuleQuiz(courseId, moduleId, quizId): Promise<void>` → `DELETE /api/courses/{courseId}/modules/{moduleId}/quizzes/{quizId}`

- [ ] **Step 1: Write the failing test**

No unit test harness exists for the adapter; verification is via the E2E spec in Task 4 (mocked DELETE routes return 200).

- [ ] **Step 2: Implement both functions**

Model on `deleteModuleLesson` (lines 625-641) and `deleteCourseModule` (lines 976-989):

```js
async function deleteModuleContentBlock(courseId, moduleId, blockId) {
  const response = await sendRequest(
    `/api/courses/${courseId}/modules/${moduleId}/blocks/${blockId}`,
    { method: 'DELETE', failureMessage: 'We couldn’t remove that activity.' },
  );
  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn’t remove that activity. Please try again.',
      response.status,
      readFieldErrors(await readJson(response)),
    );
  }
}

async function deleteModuleQuiz(courseId, moduleId, quizId) {
  const response = await sendRequest(
    `/api/courses/${courseId}/modules/${moduleId}/quizzes/${quizId}`,
    { method: 'DELETE', failureMessage: 'We couldn’t remove that quiz.' },
  );
  if (!response.ok) {
    throw new BackendRequestError(
      'We couldn’t remove that quiz. Please try again.',
      response.status,
      readFieldErrors(await readJson(response)),
    );
  }
}
```

- [ ] **Step 3: Export both**

Add `deleteModuleContentBlock` and `deleteModuleQuiz` to the `backend` export object.

- [ ] **Step 4: Lint**

Run: `cd frontend && npx oxlint src/lib/backendAdapter.js`. Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/lib/backendAdapter.js
git commit -m "feat(frontend): expose activity delete adapter functions"
```

---

### Task 3: Page UX — palette icons and per-activity delete

**Files:**
- Modify: `frontend/src/pages/instructor/InstructorModules.jsx:1-1545` — add inline SVG icons to `ACTIVITY_PALETTE` buttons; add Delete button per canvas activity with confirm/optimistic-delete/rollback.

**Interfaces:**
- Consumes: `backend.deleteModuleContentBlock`, `backend.deleteModuleQuiz` (Task 2).
- Produces: updated JSX with icons + delete behavior; no signature changes to existing handlers.

- [ ] **Step 1: Add icons to palette buttons**

Add an `ICONS` map keyed by `ACTIVITY_PALETTE.value` (TEXT/IMAGE/VIDEO/CODE/QUIZ) with small inline SVGs (16x16, stroke currentColor). Render the icon before `{item.label}` in each palette button; keep the trailing `+` span. No layout change.

- [ ] **Step 2: Add Delete button per canvas activity**

In the activity `<li>` action bar (after the publish toggle), add:
```jsx
<button
  type="button"
  disabled={deletingActivityId === getActivityKey(activity) || reorderingModuleId !== null || updatingActivityId !== null}
  onClick={() => void deleteActivity(module.id, activity)}
  className="min-h-10 rounded-[9px] px-2 font-display text-[12px] font-bold text-state-danger underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
>
  Delete
</button>
```

Add state `const [deletingActivityId, setDeletingActivityId] = useState('');`

- [ ] **Step 3: Implement `deleteActivity`**

```js
async function deleteActivity(moduleId, activity) {
  const key = `${courseId}:${moduleId}`;
  if (!window.confirm(`Delete "${activity.title || activity.blockType}"?`)) return;
  setDeletingActivityId(getActivityKey(activity));
  setActivityLoadErrors((current) => ({ ...current, [key]: '' }));
  const previous = activitiesByModule[key] ?? [];
  setActivitiesByModule((current) => ({
    ...current,
    [key]: current[key]?.filter((item) => getActivityKey(item) !== getActivityKey(activity)) ?? [],
  }));
  try {
    if (activity.activityKind === 'QUIZ') {
      await backend.deleteModuleQuiz(courseId, moduleId, activity.id);
    } else {
      await backend.deleteModuleContentBlock(courseId, moduleId, activity.id);
    }
  } catch (cause) {
    setActivitiesByModule((current) => ({
      ...current,
      [key]: previous,
    }));
    setActivityLoadErrors((current) => ({
      ...current,
      [key]: cause instanceof Error ? cause.message : 'We couldn’t delete that activity.',
    }));
  } finally {
    setDeletingActivityId('');
  }
}
```

- [ ] **Step 4: Verify E2E-relevant behaviors compile/lint**

Run: `cd frontend && npx oxlint src/pages/instructor/InstructorModules.jsx`. Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/pages/instructor/InstructorModules.jsx
git commit -m "feat(frontend): palette icons and delete activity in lesson canvas"
```

---

### Task 4: E2E tests for icons and deletion

**Files:**
- Modify: `frontend/tests/interactive-lessons.spec.js` — add three tests.

**Interfaces:**
- Consumes: mocked `**/api/courses/1/modules/10/**` DELETE routes fulfilling 200 with the deleted id.

- [ ] **Step 1: Write the failing tests**

```js
test('palette component buttons show icons', async ({ page }) => {
  await openInstructorModuleEditor(page)
  const buttons = page.locator('aside >> button').filter({ hasText: /Text block|Image block|Video block|Code block|Quick check/ })
  await expect(buttons.first()).toContainText('Text block')
  await expect(page.locator('aside svg').first()).toBeVisible()
})

test('instructor can delete a content block from the lesson canvas', async ({ page }) => {
  await openInstructorModuleEditor(page)
  await page.route('**/api/courses/1/modules/10/blocks/30', async (route) => {
    if (route.request().method() === 'DELETE') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Content block deleted', id: '30' }) })
      return
    }
    await route.fallback()
  })
  await page.getByRole('button', { name: 'Delete', exact: false }).first().click()
  await page.getByRole('dialog').filter({ hasText: /Delete/ }).getByRole('button', { name: /OK|Delete/ }).click() // accept confirm
  await expect(page.getByText('Objects combine state and behavior.')).toHaveCount(0)
})

test('instructor can delete a quick check from the lesson canvas', async ({ page }) => {
  await openInstructorModuleEditor(page)
  await page.route('**/api/courses/1/modules/10/quizzes/40', async (route) => {
    if (route.request().method() === 'DELETE') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Quiz deleted', id: '40' }) })
      return
    }
    await route.fallback()
  })
  await page.getByRole('button', { name: 'Delete' }).last().click()
  await page.getByRole('dialog').filter({ hasText: /Delete/ }).getByRole('button', { name: /OK|Delete/ }).click()
  await expect(page.getByText('Recall check')).toHaveCount(0)
})
```

Note: Playwright `page.on('dialog', d => d.accept())` is cleaner than clicking dialog buttons — use that instead.

- [ ] **Step 2: Run the new tests**

Run: `cd frontend && npx playwright test tests/interactive-lessons.spec.js --grep "icons|delete|Delete"`. Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add frontend/tests/interactive-lessons.spec.js
git commit -m "test(e2e): palette icons and activity deletion"
```

---

### Task 5: Full verification

**Files:** none (verification only).

- [ ] **Step 1: Lint frontend**

Run: `cd frontend && npx oxlint`. Expected: no errors.

- [ ] **Step 2: Build frontend**

Run: `cd frontend && npm run build`. Expected: BUILD SUCCESS.

- [ ] **Step 3: Compile backend**

Run: `mvn -q -pl backend compile`. Expected: BUILD SUCCESS.

- [ ] **Step 4: Run the interactive-lessons E2E spec**

Run: `cd frontend && npx playwright test tests/interactive-lessons.spec.js`. Expected: all existing + new tests pass.

- [ ] **Step 5: Commit final state**

```bash
git add -A
git commit -m "feat: improve lesson creation — draggable blocks, palette icons, deletable activities"
```

---

## Self-Review

1. **Spec coverage:** draggable canvas blocks — retained/verified (existing drag handlers untouched, Task 3 only adds a button); palette icons — Task 3 step 1; deleteable blocks — Task 3 + backend DELETE already exists; deleteable quizzes — Task 1 new endpoint + Task 2 adapter + Task 3 handler. All covered.
2. **Step scan:** every step writes exactly one reasonable thing; no TBD lines remain.
3. **Type consistency:** `deleteModuleContentBlock`/`deleteModuleQuiz` signatures match Task 2 and are consumed by Task 3's `deleteActivity`. Backend `delete` returns void consistent with `LessonContentBlockService.delete`.
4. **Review Focus:** (1) drag preserved — existing `draggable`/`onDragStart` handlers untouched; (2) orphan attempts — `QuizService.delete` calls `attemptRepository.deleteByQuizId`; (3) confirm/rollback — `deleteActivity` guards on confirm and restores `previous` on error; (4) empty-lesson state — existing UI already renders "ready for its first activity" when list is empty; (5) icons — inline SVGs, stroke currentColor, no layout impact.
5. **Proportion:** plan is ~2.5x the user request but maps 1:1 to code + tests; acceptable for a cross-layer feature.

Plan complete and saved to `docs/superpowers/plans/2026-12-08-lesson-creation-improvements.md`. Please review the plan. Does it capture what you want, and which execution approach should we use?

- **Native** — I implement every task myself in this session, then one fresh reviewer on the most capable model checks the whole branch. Cheapest and fastest. (Recommended here: 5 small, tightly coupled tasks sharing the same file interfaces.)
- **Subagent-driven** — A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review.