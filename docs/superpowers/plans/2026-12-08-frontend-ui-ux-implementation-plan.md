# Frontend UI/UX Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remediate the AktiboLMS frontend so it stops feeling "generic, cluttered, and static" — a token-first, accessible, motion-respecting UI with no dead affordances, verified by oxlint, Playwright, and a WCAG AA contrast audit.

**Architecture:** Approach A (Polish & tighten): refine existing components and screens rather than redesigning. Introduce a small shared component library (Toast, Dialog primitive, ConfirmDialog, EmptyState, StatTile, Select, Validation Input, Password Input, Skeleton) so screens stop hand-rolling inconsistent UI. Rework the 11 priority screens in order, then close adapter/data gaps. No backend work except frontend-visible adapter fixes.

**Tech Stack:** React 19.3.1 + Vite + Tailwind CSS; lint via oxlint (`npm run lint`); e2e tests via Playwright (`npm run test:e2e`, testDir `./tests`, baseURL `http://localhost:5173`); React Router DOM; design tokens live in `frontend/tailwind.config.js` and `frontend/src/index.css`.

**Spec:** `docs/superpowers/plans/2026-12-08-frontend-ui-ux-improvement.md` (the design doc this plan implements — travels with this plan; executors read both).

**Note on version control:** The AktiboLMS folder has no `.git` (read-only exploration so far). Commit steps below are checkpoints; run `git commit` only once a repository is initialized. Until then, treat each task's saved files as its checkpoint.

---

## Global Constraints

(copied verbatim from the spec; every task implicitly includes these)

- Stack: React + Vite + Tailwind; lint via oxlint; tests via Playwright.
- Frontend-only branch; backend changes limited to adapter-wrapper fixes that unblock frontend states.
- Figma parity rule: match Figma file `pbwH8HfRI2LyN2nJI9IKID`; no aesthetic deviation beyond token-driven polish.
- Existing token scale in `tailwind.config.js` / `index.css` (colors: aktif-navy #000e53, aktif-gold #ffb700, surface-light #f4f6fa, surface-white, text-primary #15203a, text-secondary #596579, text-muted #cfd6e5, text-inverse #ffffff, state-danger #a32c3b, border-focus #ffb700; fonts Inter/Lexend Exa/Castoro Titling; type scale xs–14xl; borderRadius sm–7xl; fixed heights nav 104px / brand 56px / btn 48px).
- Approach A (Polish & tighten) — refine, don't redesign.
- No `.env`, `credentials.json`, JWT_SECRET, or test credentials committed.
- No arbitrary `text-[*]`, `h-[*]`, `border-[#...]`, `bg-[#...]` values; add missing sizes/colors to the token config instead.
- All motion gated by `prefers-reduced-motion`; no instant dialog/unmount without exit motion; focus restored to trigger on dialog close; focus trapped inside dialogs.
- Definition of done (overall and per phase): oxlint clean, Playwright green, contrast checks passed (WCAG AA 4.5:1), keyboard operability verified, Figma parity review approved.

---

## Review Focus

The five input classes/failure modes the spec implies but no task's tests automatically exercise — each is pinned to an owning task below:

1. **Small gray text contrast** (10–14px on navy/white surfaces): a reasonable person expects every text token to meet WCAG AA 4.5:1. Test: contrast audit + Playwright check that no `text-[#d1d8ee]`/hardcoded low-contrast color remains. Owning task: Phase 0 Task 0.3, Phase 2 Task 2.1, Phase 4 Task 4.3.
2. **Dialog focus escape**: a reasonable person expects Tab to stay inside an open dialog and focus to return to the trigger on close. Test: Playwright Tab-traversal + focus-restoration checks on ConfirmLogoutDialog, FormValidationOverlay, SelectOptionOverlay. Owning task: Phase 4 Task 4.1.
3. **Dead affordance**: a reasonable person expects every visible button/link to either work, be disabled with a reason, or be hidden. Test: Playwright click handlers fire (or are disabled) on all CTAs in priority screens; no `document.getElementById` focus hacks. Owning task: each screen task (Phases 2–4).
4. **Token regression**: a reasonable person expects no new arbitrary-value styles to be introduced. Test: oxlint + grep audit that `text-[`, `h-[`, `border-[#`, `bg-[#` do not increase after Phase 0. Owning task: Phase 0 Task 0.3, all subsequent tasks.
5. **Reduced-motion violation**: a reasonable person expects `prefers-reduced-motion: reduce` to disable animation while keeping layout intact. Test: Playwright with reduced motion enabled verifies entrances/exits/toasts/skeletons are instant and non-overlapping. Owning task: Phase 5 Task 5.3.

---

## File Structure Map

**Created files:**

| File | Responsibility |
|---|---|
| `frontend/src/components/ui/Toast.jsx` | Toast component (appear/dismiss motion, auto-dismiss 4–6s, close button, top-right placement) |
| `frontend/src/components/ui/ToastProvider.jsx` | Toast context + `useToast` hook |
| `frontend/src/components/ui/DialogPrimitive.jsx` | Focus-trap dialog base: focus containment, focus restoration to trigger, entrance/exit motion, `aria-describedby` |
| `frontend/src/components/ui/ConfirmDialog.jsx` | Confirm before publish/archive/logout; safe action visually primary; built on DialogPrimitive |
| `frontend/src/components/ui/EmptyState.jsx` | Empty/placeholder with actionable next step (illustration slot, heading, body, primary action) |
| `frontend/src/components/ui/StatTile.jsx` | Metric card (label, value, optional delta/trend; unified "—" placeholder convention) |
| `frontend/src/components/ui/Select.jsx` | Shared select built on shared Input styling; label/error support; keyboard navigable |
| `frontend/src/components/ui/ValidationInput.jsx` | Shared Input with field-level invalid state (`aria-invalid`, `aria-describedby` error text) |
| `frontend/src/components/ui/PasswordInput.jsx` | ValidationInput with `type='password'`, `autoComplete='new-password'` |
| `frontend/src/components/ui/Skeleton.jsx` | Pulse-animation loading placeholder |
| `frontend/src/lib/useDocumentTitle.js` | Document-title management helper |
| `frontend/src/components/layout/SkipLink.jsx` | Skip-to-content link (visible on focus) |

**Modified files:**

| File | Responsibility |
|---|---|
| `frontend/tailwind.config.js` | Add missing token sizes/colors (contrast-safe colors, missing type scale steps) |
| `frontend/src/index.css` | Add missing CSS variable tokens; ensure `prefers-reduced-motion` block covers new motion |
| `frontend/src/pages/student/StudentModules.jsx` | Contrast fix, loading flag, error state + retry, resume guard, count alignment, summary metric, empty-state action, card restructure, token sizes, tabIndex on disabled links |
| `frontend/src/pages/student/StudentEnrollCourse.jsx` | CTA relabel/wire, selection by id, shared Input password, fieldErrors inline, stable live region, contrast, status pill token, clear action, search row simplify, token sizes |
| `frontend/src/pages/student/StudentProgress.jsx` | Tab semantics, real/removed stat tiles, CONTINUE LEARNING handler, module completion/activity real or collapsed, error state + retry, shared Card/StatTile, token sizes |
| `frontend/src/pages/instructor/InstructorCourses.jsx` | Publish status-only + toast confirm + dismissible banner, batch module counts/skeleton, remove duplicate pill, remove "Most units", align action rows + keyboard cards, ARCHIVED filter, stagger reveal, filters panel exit |
| `frontend/src/pages/instructor/InstructorPublishReview.jsx` | Wire publish handler + course context picker, split primary/secondary + confirm dialog, replace static sections |
| `frontend/src/pages/instructor/InstructorPracticeEditor.jsx` | Wire handlers or disable, real question editor or CTA, shared Button |
| `frontend/src/pages/instructor/InstructorCourseAnalytics.jsx` | Validate courseId + redirect/error, fix average progress label/value, render only sections with data + date-range controls, unified placeholder, activePath query-string match |
| `frontend/src/components/overlays/ConfirmLogoutDialog.jsx` | Focus trap/restoration, `aria-describedby`, exit animation, safe action primary |
| `frontend/src/components/overlays/FormValidationOverlay.jsx` | Focus trap/restoration, `aria-describedby` |
| `frontend/src/components/overlays/SelectOptionOverlay.jsx` | Focus trap/restoration, `aria-describedby`, stable id keys, selected state + confirmation |
| `frontend/src/pages/overlays/OverlayPreview.jsx` | Loading flag + skeleton, error + retry, real handlers or preview-only label, activePath from route |
| `frontend/src/pages/HelpSupport.jsx` | Wire support-request endpoint or disable, isSubmitting disabled + success, required/aria-required, aria-invalid + aria-describedby + focus move, content-sized heights, action link, min body size |
| `frontend/src/pages/NotFound.jsx` | Document title, search/suggestions, valid activePath, remove fixed height |
| `frontend/src/components/account/AccountSidebar.jsx` | max-height + overflow + responsive width, centralized routes + path fix, sign-out action, heading/aria-label |
| `frontend/src/lib/backendAdapter.js` | 401-gate student endpoints, logout revocation best-effort, preserve status+body on JSON parse error |
| `frontend/src/lib/lessonMedia.js` | Discriminated `kind` result, validate image extensions |

**Test files (created):**

| File | Responsibility |
|---|---|
| `frontend/tests/contrast-audit.spec.js` | Asserts no hardcoded low-contrast colors remain on priority screens |
| `tests/dialog-focus.spec.js` | Asserts focus trap + restoration on all three overlays |
| `tests/dead-affordance.spec.js` | Asserts all CTAs on priority screens work or are disabled |
| `tests/reduced-motion.spec.js` | Asserts animation disabled under `prefers-reduced-motion` |
| Per-screen Playwright specs for each priority screen (task-owned) |

---

## Phase 0 — Foundations & lint cleanup

### Task 0.1: Add missing token sizes/colors to tailwind.config.js + index.css

**Files:**
- Modify: `frontend/tailwind.config.js`
- Modify: `frontend/src/index.css`

**Interfaces:**
- Consumes: none (foundational)
- Produces: token entries consumed by all later tasks (contrast-safe text colors, missing type-scale steps, any missing borderRadius/spacing values)

- [ ] **Step 1: Survey arbitrary-value usage**

Run: `rg 'text-\[|h-\[|border-\[|bg-\[|min-h-\[|max-w-\[|min-w-\[|leading-\[|gap-\[|px-\[|py-\[|pt-\[|pb-\[|rounded-\[|shadow-\[|tracking-\[|font-\[` over `frontend/src` to inventory every arbitrary-value style.

Expected: a list of file:line occurrences, grouped by file.

- [ ] **Step 2: Add missing token values**

In `tailwind.config.js`, add any missing type-scale steps, colors, radii, spacings, heights, widths needed to replace the inventoried arbitrary values (prefer reusing existing tokens; add only what's genuinely absent). In `index.css`, add matching CSS variables.

Expected: `tailwind.config.js` and `index.css` extended; no new arbitrary values needed afterward.

- [ ] **Step 3: Verify lint still clean**

Run: `cd frontend && npm run lint`

Expected: oxlint exits 0, no new errors.

- [ ] **Step 4: Checkpoint**

Save all modified files. (No git repository present — commit when initialized.)

---

### Task 0.2: Skip-to-content link + document-title management

**Files:**
- Create: `frontend/src/components/layout/SkipLink.jsx`
- Create: `frontend/src/lib/useDocumentTitle.js`
- Modify: `frontend/src/App.jsx` (wrap app shell, inject SkipLink + title management)
- Modify: `frontend/src/index.css` (skip-link focus styles)

**Interfaces:**
- Consumes: none
- Produces: `SkipLink` component (visible on focus, jumps to main content), `useDocumentTitle(title)` hook

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/skip-link.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('skip link is visible on focus and moves focus to main content', async ({ page }) => {
  await page.goto('/courses/enroll')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: /skip to main content/i })
  await expect(skip).toBeVisible()
  await skip.click()
  await expect(page.getByRole('main')).toBeFocused()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/skip-link.spec.js`

Expected: FAIL — SkipLink component does not exist.

- [ ] **Step 3: Implement SkipLink + useDocumentTitle**

Write `SkipLink.jsx` (visually hidden until focus, href to `#main`, moves focus to `<main>`), `useDocumentTitle.js` (sets `document.title` with "– AktiboLMS" suffix), and wire both into `App.jsx` root layout.

Expected: components exist and are exported.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/skip-link.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 0.3: Remove arbitrary-value styles (token migration sweep)

**Files:**
- Modify: every file flagged in Task 0.1 survey (replace `text-[*]`, `h-[*]`, `border-[#...]`, `bg-[#...]`, etc. with token classes)

**Interfaces:**
- Consumes: tokens added in Task 0.1
- Produces: token-first class usage across all audited files

- [ ] **Step 1: Write the regression test**

Create `frontend/tests/token-regression.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('no arbitrary-value utility classes remain in the built output', async ({ page }) => {
  // Proxy: scan source via lint rule is preferred; this spec checks rendered text sizes are sane
  await page.goto('/courses/enroll')
  const computed = await page.evaluate(() => {
    const els = document.querySelectorAll('p, span, div, h1, h2, h3, h4, h5, h6, button, label')
    return Array.from(els).map(el => getComputedStyle(el).fontSize)
  })
  // Every rendered size should be a standard token step, not an arbitrary pixel value
  for (const size of computed) {
    expect(['10px','11px','12px','13px','14px','15px','16px','18px','20px','21px','24px','26px','30px','32px','34px','36px','40px','48px','56px','64px','72px']).toContain(size)
  }
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/token-regression.spec.js`

Expected: FAIL or not-yet-meaningful until arbitrary values removed.

- [ ] **Step 3: Migrate arbitrary values to tokens**

For each flagged occurrence from the Task 0.1 survey, replace with the nearest token class (add token to config if genuinely missing). Start with the worst contrast offenders: `text-[#d1d8ee]` → token with 4.5:1 contrast, `bg-[#fdf3e3]`/`bg-[#e9f5ef] text-[#236543]` pills → token classes, hardcoded editor colors → token classes.

Expected: zero `text-[`, `h-[`, `border-[#`, `bg-[#` occurrences remain in `frontend/src`.

- [ ] **Step 4: Verify lint + build**

Run: `cd frontend && npm run lint && npm run build`

Expected: oxlint exits 0; `vite build` exits 0.

- [ ] **Step 5: Checkpoint**

Save all files.

---

## Phase 1 — Component library

### Task 1.1: Toast component + provider

**Files:**
- Create: `frontend/src/components/ui/Toast.jsx`
- Create: `frontend/src/components/ui/ToastProvider.jsx`
- Create: `frontend/tests/toast.spec.js`

**Interfaces:**
- Consumes: none
- Produces: `ToastProvider` (context), `useToast()` hook (`show({type, message, duration?})`, `dismiss(id)`), `Toast` component (rendered by provider; appear/dismiss motion, auto-dismiss 4–6s, close button, top-right)

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/toast.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('toast appears on show and auto-dismisses', async ({ page }) => {
  await page.goto('/courses/enroll')
  await page.evaluate(() => window.__aktiboShowToast?.({ type: 'success', message: 'Saved.' }))
  await expect(page.getByText('Saved.')).toBeVisible()
  await page.waitForTimeout(5000)
  await expect(page.getByText('Saved.')).not.toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/toast.spec.js`

Expected: FAIL — `window.__aktiboShowToast` / ToastProvider not wired.

- [ ] **Step 3: Implement Toast + provider + hook**

Write `Toast.jsx` (slide-up/fade-in appear, fade-out dismiss, `prefers-reduced-motion` instant), `ToastProvider.jsx` (context + `useToast`), and mount provider in `App.jsx` root; expose `window.__aktiboShowToast` for test bridging.

Expected: toast appears, auto-dismisses after ~5s, close button works, motion respects reduced motion.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/toast.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 1.2: Dialog primitive (focus trap, restoration, entrance/exit)

**Files:**
- Create: `frontend/src/components/ui/DialogPrimitive.jsx`
- Create: `frontend/tests/dialog-primitive.spec.js`

**Interfaces:**
- Consumes: none
- Produces: `DialogPrimitive({open, onClose, title, children, triggerRef?})` — focus containment while open, focus restored to trigger on close, entrance/exit motion, `aria-describedby` wiring point

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/dialog-primitive.spec.js` (Tab-trap + focus-restore):

```js
import { expect, test } from '@playwright/test'

test('Tab stays inside dialog and focus returns to trigger on close', async ({ page }) => {
  await page.goto('/courses/enroll')
  // open dialog via trigger
  await page.getByRole('button', { name: /open dialog/i }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator(':focus')).toBeInside(page.getByRole('dialog'))
  await page.getByRole('button', { name: /close/i }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.getByRole('button', { name: /open dialog/i })).toBeFocused()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/dialog-primitive.spec.js`

Expected: FAIL — DialogPrimitive does not exist.

- [ ] **Step 3: Implement DialogPrimitive**

Write `DialogPrimitive.jsx` with focus trap (Tab cycles within dialog), focus restoration on close, entrance/exit fade+scale motion gated by `prefers-reduced-motion`, and `aria-describedby` support via a `descriptionId` prop.

Expected: focus trap and restoration work; motion instant under reduced motion.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/dialog-primitive.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 1.3: ConfirmDialog

**Files:**
- Create: `frontend/src/components/ui/ConfirmDialog.jsx`
- Create: `frontend/tests/confirm-dialog.spec.js`

**Interfaces:**
- Consumes: `DialogPrimitive` (Task 1.2)
- Produces: `ConfirmDialog({open, onConfirm, onCancel, title, description, confirmLabel, cancelLabel, destructive?})` — safe/cancel action visually primary, confirm de-emphasized unless destructive

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/confirm-dialog.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('confirm dialog cancel is visually primary and returns focus', async ({ page }) => {
  await page.goto('/courses/enroll')
  await page.click('text=open confirm')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('button', { name: /cancel/i })).toHaveClass(/primary|ring-2|border/)
  await page.click('text=cancel')
  await expect(page.getByRole('dialog')).not.toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/confirm-dialog.spec.js`

Expected: FAIL — ConfirmDialog does not exist.

- [ ] **Step 3: Implement ConfirmDialog**

Build on `DialogPrimitive`; safe action visually primary; exit animation before unmount.

Expected: renders; cancel primary; focus restored.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/confirm-dialog.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 1.4: EmptyState component

**Files:**
- Create: `frontend/src/components/ui/EmptyState.jsx`
- Create: `frontend/tests/empty-state.spec.js`

**Interfaces:**
- Consumes: none
- Produces: `EmptyState({illustration, heading, body, action, actionLabel})` — heading, body, optional illustration slot, primary action button/link

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/empty-state.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('empty state renders heading, body, and actionable next step', async ({ page }) => {
  await page.goto('/courses/enroll')
  await page.evaluate(() => window.__aktiboRenderEmptyState?.({ heading: 'No modules', body: 'Pick another course', actionLabel: 'Browse catalogue' }))
  await expect(page.getByHeading('No modules')).toBeVisible()
  await expect(page.getByText('Pick another course')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Browse catalogue' })).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/empty-state.spec.js`

Expected: FAIL — EmptyState does not exist.

- [ ] **Step 3: Implement EmptyState**

Write `EmptyState.jsx` with illustration slot, heading, body, primary action; used later by StudentModules, StudentEnrollCourse, NotFound, overlay empty states.

Expected: component exported; renders all slots.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/empty-state.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 1.5: StatTile component

**Files:**
- Create: `frontend/src/components/ui/StatTile.jsx`
- Create: `frontend/tests/stat-tile.spec.js`

**Interfaces:**
- Consumes: none
- Produces: `StatTile({label, value, delta?, trend?})` — unified "—" placeholder convention (no mixed "…" vs "—")

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/stat-tile.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('stat tile renders label and value, placeholder is em dash', async ({ page }) => {
  await page.goto('/courses/enroll')
  await page.evaluate(() => window.__aktiboRenderStatTile?.({ label: 'Average progress', value: '—' }))
  await expect(page.getByText('Average progress')).toBeVisible()
  await expect(page.getByText('—')).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/stat-tile.spec.js`

Expected: FAIL — StatTile does not exist.

- [ ] **Step 3: Implement StatTile**

Write `StatTile.jsx` — label, value, optional delta/trend; placeholder convention is em dash "—" everywhere.

Expected: component exported; placeholder is "—".

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/stat-tile.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 1.6: Select component

**Files:**
- Create: `frontend/src/components/ui/Select.jsx`
- Create: `frontend/tests/select.spec.js`

**Interfaces:**
- Consumes: shared `Input` styling pattern
- Produces: `Select({label, options, value, onChange, error?})` — built on shared Input styling, keyboard navigable

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/select.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('select opens and keyboard-selects an option', async ({ page }) => {
  await page.goto('/courses/enroll')
  await page.click('text=Select course')
  await page.getByRole('option', { name: 'Information Management' }).click()
  await expect(page.getByText('Information Management')).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/select.spec.js`

Expected: FAIL — Select does not exist.

- [ ] **Step 3: Implement Select**

Write `Select.jsx` on shared Input styling; keyboard navigable; replaces hand-rolled course switcher in StudentModules.

Expected: opens on click, keyboard-selectable, closes on selection.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/select.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 1.7: Validation Input + Password Input

**Files:**
- Create: `frontend/src/components/ui/ValidationInput.jsx`
- Create: `frontend/src/components/ui/PasswordInput.jsx`
- Create: `frontend/tests/validation-input.spec.js`

**Interfaces:**
- Consumes: shared `Input` component
- Produces: `ValidationInput({label, error, invalid, ...inputProps})` (`aria-invalid`, `aria-describedby` error text, red border + helper text on error), `PasswordInput({label, error, ...})` (`type='password'`, `autoComplete='new-password'`)

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/validation-input.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('invalid input gets aria-invalid and error text via aria-describedby', async ({ page }) => {
  await page.goto('/courses/enroll')
  await page.fill('text=enrolment code', 'wrong')
  await page.click('text=submit')
  const input = page.getByLabel('Enrolment code')
  await expect(input).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText(/code/)).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/validation-input.spec.js`

Expected: FAIL — ValidationInput does not exist.

- [ ] **Step 3: Implement ValidationInput + PasswordInput**

Write `ValidationInput.jsx` (field-level invalid state) and `PasswordInput.jsx` (password with `autoComplete='new-password'`). Replaces raw password input in StudentEnrollCourse.

Expected: invalid inputs get `aria-invalid='true'` and describedby error text.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/validation-input.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 1.8: Skeleton component

**Files:**
- Create: `frontend/src/components/ui/Skeleton.jsx`
- Create: `frontend/tests/skeleton.spec.js`

**Interfaces:**
- Consumes: none
- Produces: `Skeleton({width, height, className?})` — pulse animation, disabled under `prefers-reduced-motion` (solid color)

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/skeleton.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('skeleton renders and pulses unless reduced motion', async ({ page }) => {
  await page.goto('/courses/enroll')
  await page.evaluate(() => window.__aktiboRenderSkeleton?.({ width: '100px', height: '20px' }))
  await expect(page.getByTestId('skeleton')).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/skeleton.spec.js`

Expected: FAIL — Skeleton does not exist.

- [ ] **Step 3: Implement Skeleton**

Write `Skeleton.jsx` — pulse animation keyed to `prefers-reduced-motion`.

Expected: component exported; renders pulse; static under reduced motion.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/skeleton.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

## Phase 2 — Student screens

### Task 2.1: StudentModules (priority 1)

**Files:**
- Modify: `frontend/src/pages/student/StudentModules.jsx`
- Create: `frontend/tests/student-modules.spec.js`

**Interfaces:**
- Consumes: `EmptyState` (Task 1.4), `StatTile` (Task 1.5), `Select` (Task 1.6), `Toast`/`useToast` (Task 1.1), `Skeleton` (Task 1.8)
- Produces: reworked StudentModules with contrast-safe course info, loading flag, error state + retry, resume guard, aligned counts, real/removed summary metric, actionable empty state, restructured module card, token sizes, tabIndex on disabled links

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/student-modules.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('student modules shows error state with retry on load failure', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('aktibo.session', JSON.stringify({
      accessToken: 'e2e-token', tokenType: 'Bearer', role: 'STUDENT',
      user: { id: 12, firstName: 'Demo', lastName: 'Student' },
    }))
  })
  await page.route('**/api/modules?*', (route) => route.fulfill({ status: 500 }))
  await page.goto('/courses/modules')
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByRole('button', { name: /retry/i }).click()
  await expect(page.getByRole('alert')).not.toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/student-modules.spec.js`

Expected: FAIL — no error state / retry exists.

- [ ] **Step 3: Implement StudentModules rework**

- Replace `text-[#d1d8ee]` course-info with contrast-safe token (≥4.5:1).
- Add per-course loading flag; `status='loading'` on course switch; show "Loading modules…" until data (no empty-state flash).
- Render error state (message + retry) when `lessonStatus === 'error'`.
- Hide/disable RESUME LEARNING when no resolvable first lesson or published module.
- Align module counts (pill counts published modules only).
- Replace hardcoded "—" summary metric with real computed stat or remove column.
- Add actionable next step to "No modules published yet" empty state (browse catalogue / pick another course) using `EmptyState`.
- Restructure module card: separate lesson actions from module-level metadata; fix narrow 260px right column.
- Map arbitrary `text-[*]` sizes to token scale.
- Add `tabIndex={-1}` when `aria-disabled` on module links (or render non-interactive badge).

Expected: all audit issues for StudentModules resolved.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/student-modules.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 2.2: StudentEnrollCourse (priority 2)

**Files:**
- Modify: `frontend/src/pages/student/StudentEnrollCourse.jsx`
- Create: `frontend/tests/student-enroll-course.spec.js`

**Interfaces:**
- Consumes: `EmptyState` (1.4), `ValidationInput`/`PasswordInput` (1.7), `Select` (1.6), `Toast` (1.1), `Skeleton` (1.8)
- Produces: reworked enrolment flow — working/mislabeled CTA fixed, selection by id, shared password input, fieldErrors inline, stable live region, contrast fix, token pill, clear action, search row simplify, token sizes

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/student-enroll-course.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('enrolment shows field-level error for invalid code and success toast', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('aktibo.session', JSON.stringify({
      accessToken: 'e2e-token', tokenType: 'Bearer', role: 'STUDENT',
      user: { id: 12, firstName: 'Demo', lastName: 'Student' },
    }))
  })
  await page.route('**/api/enrollments', (route) =>
    route.fulfill({ status: 400, json: { fieldErrors: { enrolmentCode: 'Invalid enrolment code.' } } })
  )
  await page.goto('/courses/enroll')
  await page.fill('label=Enrolment code', 'WRONG')
  await page.click('text=enrol')
  await expect(page.getByLabel('Enrolment code')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText('Invalid enrolment code.')).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/student-enroll-course.spec.js`

Expected: FAIL — no field-level errors.

- [ ] **Step 3: Implement StudentEnrollCourse rework**

- Relabel hero CTA ("SEARCH COURSES") or wire to enrolment; replace `document.getElementById` focus with a ref.
- Track course selection by course id/object, not title; fix double-enrolment guard.
- Replace raw password input with `PasswordInput` + `Label`; `autoComplete='new-password'`; wire error messages.
- Surface `fieldErrors` inline under relevant inputs.
- Stable `aria-live='polite'` region for enrolment outcome (don't flip role on same element).
- Fix `text-[#d1d8ee]` hero description contrast.
- Convert status pill to token classes.
- Add "Clear" action to empty search results.
- Simplify search row to full-width field + helper text beneath.
- Map arbitrary `text-[*]` sizes to token scale.

Expected: all audit issues for StudentEnrollCourse resolved.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/student-enroll-course.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 2.3: StudentProgress (priority 3)

**Files:**
- Modify: `frontend/src/pages/student/StudentProgress.jsx`
- Create: `frontend/tests/student-progress.spec.js`

**Interfaces:**
- Consumes: `Card` (existing shared), `StatTile` (1.5), `EmptyState` (1.4), `Toast` (1.1)
- Produces: reworked progress page — real tabs, real/removed stat tiles, working CONTINUE LEARNING, real/ collapsed module completion + activity, error state + retry, token sizes

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/student-progress.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('progress tabs are keyboard operable and CONTINUE LEARNING navigates', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('aktibo.session', JSON.stringify({
      accessToken: 'e2e-token', tokenType: 'Bearer', role: 'STUDENT',
      user: { id: 12, firstName: 'Demo', lastName: 'Student' },
    }))
  })
  await page.goto('/student/progress')
  await expect(page.getByRole('tab', { name: 'OVERVIEW' })).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'ACTIVITY HISTORY' })).toHaveAttribute('aria-selected', 'true')
  await page.click('text=Continue learning')
  await expect(page).toHaveURL(/courses\/lessons/)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/student-progress.spec.js`

Expected: FAIL — tabs non-functional, CONTINUE LEARNING no handler.

- [ ] **Step 3: Implement StudentProgress rework**

- Wire OVERVIEW / ACTIVITY HISTORY / QUIZ RESULTS as real tabs (`tablist`/`tab`/`aria-selected`/`tabpanel`) or restyle as plain buttons.
- Remove unsupported static "—" stat tiles or back with real data.
- Wire CONTINUE LEARNING to resumable lesson/course.
- Populate Module completion / RECENT ACTIVITY with real progress records or collapse into honest empty state.
- Render dedicated error state (alert + retry); suppress data sections when error set.
- Adopt shared `Card` / `StatTile` instead of hand-rolled cards.
- Map arbitrary `text-[*]` sizes to token scale.

Expected: all audit issues for StudentProgress resolved.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/student-progress.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

## Phase 3 — Instructor screens

### Task 3.1: InstructorCourses (priority 4)

**Files:**
- Modify: `frontend/src/pages/instructor/InstructorCourses.jsx`
- Create: `frontend/tests/instructor-courses.spec.js`

**Interfaces:**
- Consumes: `Toast`/`useToast` (1.1), `Skeleton` (1.8), `EmptyState` (1.4), `ConfirmDialog` (1.3)
- Produces: reworked instructor home — publish status-only + toast confirm + dismissible banner, batched module counts/skeleton, no duplicate pill, no "Most units", aligned action rows + keyboard cards, ARCHIVED filter, stagger reveal, filters panel exit

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/instructor-courses.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('publish shows toast confirmation and dismissible error banner', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('aktibo.session', JSON.stringify({
      accessToken: 'e2e-token', tokenType: 'Bearer', role: 'INSTRUCTOR',
      user: { id: 12, firstName: 'Demo', lastName: 'Instructor' },
    }))
  })
  await page.route('**/api/courses/*/publish', (route) => route.fulfill({ status: 200, json: { status: 'PUBLISHED' } }))
  await page.goto('/instructor/courses')
  await page.click('text=Publish')
  await expect(page.getByText(/published/i)).toBeVisible()
  await page.getByRole('button', { name: /dismiss|close/i }).click()
  await expect(page.getByText(/published/i)).not.toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/instructor-courses.spec.js`

Expected: FAIL — publish submits whole course, no toast, non-dismissible banner.

- [ ] **Step 3: Implement InstructorCourses rework**

- Publish only the status field; show dismissible toast confirmation; give error banner a close button.
- Batch module counts in a single endpoint OR show per-card skeleton while counts load (no inline "…").
- Defer module line until loaded or use consistent skeleton.
- Remove duplicate ALL COURSES pill (keep summary line).
- Remove "Most units" sort or replace with "Newest"/"Student count".
- Fix card structure so action rows align; make cards keyboard-operable links.
- Add ARCHIVED to status filter (or remove from COURSE_STATUS).
- Staggered reveal for course list items (extend past `nth-child(6)`).
- Collapse/exit animation for filters panel.

Expected: all audit issues for InstructorCourses resolved.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/instructor-courses.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 3.2: InstructorPublishReview (entirely placeholder)

**Files:**
- Modify: `frontend/src/pages/instructor/InstructorPublishReview.jsx`
- Create: `frontend/tests/instructor-publish-review.spec.js`

**Interfaces:**
- Consumes: `ConfirmDialog` (1.3), `Toast` (1.1), `EmptyState` (1.4)
- Produces: functional publish review — wired publish handler, course context picker, split primary/secondary, confirm dialog, real or collapsed sections

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/instructor-publish-review.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('publish review requires course context and confirms before publishing', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('aktibo.session', JSON.stringify({
      accessToken: 'e2e-token', tokenType: 'Bearer', role: 'INSTRUCTOR',
      user: { id: 12, firstName: 'Demo', lastName: 'Instructor' },
    }))
  })
  await page.goto('/instructor/publish-review')
  await expect(page.getByRole('button', { name: /publish changes/i })).toBeDisabled()
  await page.selectOption('select', '41')
  await expect(page.getByRole('button', { name: /publish changes/i })).toBeEnabled()
  await page.click('text=Publish changes')
  await page.getByRole('button', { name: /confirm/i }).click()
  await expect(page.getByText(/published/i)).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/instructor-publish-review.spec.js`

Expected: FAIL — page is placeholder, no handler, no course context.

- [ ] **Step 3: Implement InstructorPublishReview**

- Wire publish handler; add course context picker or redirect-to-create guidance; remove empty shell sections until real data exists.
- Split primary publish from secondary navigation; stack below breakpoint; confirmation dialog before publishing.
- Replace static learner preview / publishing summary with real data or collapse.

Expected: page functional or honestly placeholder with guidance.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/instructor-publish-review.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 3.3: InstructorPracticeEditor (static shell)

**Files:**
- Modify: `frontend/src/pages/instructor/InstructorPracticeEditor.jsx`
- Create: `frontend/tests/instructor-practice-editor.spec.js`

**Interfaces:**
- Consumes: shared `Button` component
- Produces: wired save/preview/back handlers or disabled, real question editor or "Create your first question" CTA

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/instructor-practice-editor.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('practice editor offers a create-question entry point', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('aktibo.session', JSON.stringify({
      accessToken: 'e2e-token', tokenType: 'Bearer', role: 'INSTRUCTOR',
      user: { id: 12, firstName: 'Demo', lastName: 'Instructor' },
    }))
  })
  await page.goto('/instructor/practice-editor')
  await expect(page.getByRole('button', { name: /create your first question/i })).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/instructor-practice-editor.spec.js`

Expected: FAIL — static shell, no entry point.

- [ ] **Step 3: Implement InstructorPracticeEditor**

- Wire SAVE QUESTION / PREVIEW QUESTION / BACK handlers or disable/hide until backend exists.
- Replace prompt/answer/feedback panels with real question editor or "Create your first question" CTA.
- Migrate buttons to shared `Button` component.

Expected: no dead affordances; editor functional or guided.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/instructor-practice-editor.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 3.4: InstructorCourseAnalytics (mostly empty)

**Files:**
- Modify: `frontend/src/pages/instructor/InstructorCourseAnalytics.jsx`
- Create: `frontend/tests/instructor-course-analytics.spec.js`

**Interfaces:**
- Consumes: `StatTile` (1.5), `Skeleton` (1.8), `EmptyState` (1.4)
- Produces: validated courseId, correct average-progress label/value, sections rendered only with data, date-range controls, unified placeholder, activePath query-string match

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/instructor-course-analytics.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('analytics redirects when courseId missing and shows real average progress', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('aktibo.session', JSON.stringify({
      accessToken: 'e2e-token', tokenType: 'Bearer', role: 'INSTRUCTOR',
      user: { id: 12, firstName: 'Demo', lastName: 'Instructor' },
    }))
  })
  await page.route('**/api/courses/analytics?*', (route) =>
    route.fulfill({ status: 200, json: { averageProgress: 68, moduleCompletions: 12 } })
  )
  await page.goto('/instructor/analytics?courseId=41')
  await expect(page.getByText('Average progress')).toBeVisible()
  await expect(page.getByText('68%')).toBeVisible()
  await expect(page.getByText('No data')).not.toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/instructor-course-analytics.spec.js`

Expected: FAIL — label/value mismatch, empty sections.

- [ ] **Step 3: Implement InstructorCourseAnalytics**

- Validate courseId; redirect to /instructor/courses or show error when absent/invalid.
- Correct "Average progress" label/value mismatch (actual % or relabel).
- Render only sections with available data; add date-range/period controls; actionable empty states.
- Unified placeholder convention ("—" not mixed with "…").
- Fix `activePath` highlight on query-string routes.

Expected: analytics page honest and functional where data exists.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/instructor-course-analytics.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

## Phase 4 — Overlays / account / HelpSupport / NotFound / AccountSidebar

### Task 4.1: Dialog overlays (focus trap, restoration, aria-describedby, exit)

**Files:**
- Modify: `frontend/src/components/overlays/ConfirmLogoutDialog.jsx`
- Modify: `frontend/src/components/overlays/FormValidationOverlay.jsx`
- Modify: `frontend/src/components/overlays/SelectOptionOverlay.jsx`
- Create: `frontend/tests/dialog-focus.spec.js`

**Interfaces:**
- Consumes: `DialogPrimitive` (Task 1.2)
- Produces: all three overlays rebuilt on `DialogPrimitive` with focus trap, focus restoration, `aria-describedby`, exit animation before unmount, safe action visually primary

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/dialog-focus.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('all overlays trap focus, restore focus, and expose description', async ({ page }) => {
  await page.goto('/courses/enroll')
  await page.click('text=open logout dialog')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator(':focus')).toBeInside(page.getByRole('dialog'))
  await page.click('text=stay signed in')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.getByRole('button', { name: /log out/i })).toBeFocused()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/dialog-focus.spec.js`

Expected: FAIL — overlays lack focus trap/restoration/aria-describedby.

- [ ] **Step 3: Rebuild overlays on DialogPrimitive**

- ConfirmLogoutDialog: focus trap/restoration, `aria-describedby` on description, exit animation, safe action (STAY SIGNED IN) visually primary, LOG OUT de-emphasized.
- FormValidationOverlay: focus trap/restoration, `aria-describedby` on message box.
- SelectOptionOverlay: focus trap/restoration, `aria-describedby`, stable id keys (`key={option.id}`), selected visual state, confirmation for consequential choices.

Expected: Tab never escapes; focus returns on close; descriptions exposed.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/dialog-focus.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 4.2: OverlayPreview (loading state, errors, real handlers)

**Files:**
- Modify: `frontend/src/pages/overlays/OverlayPreview.jsx`
- Create: `frontend/tests/overlay-preview.spec.js`

**Interfaces:**
- Consumes: `Skeleton` (1.8), `Toast` (1.1), `EmptyState` (1.4)
- Produces: loading flag + skeleton during course fetch, error message + retry on failure, real handlers or preview-only label, `activePath` derived from route

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/overlay-preview.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('overlay preview shows skeleton while loading then options', async ({ page }) => {
  await page.route('**/api/courses', (route) =>
    route.fulfill({ status: 200, json: [{ id: 1, title: 'Course A' }] }, { delay: 200 })
  )
  await page.goto('/overlays/preview')
  await expect(page.getByTestId('skeleton')).toBeVisible()
  await expect(page.getByText('Course A')).toBeVisible()
  await expect(page.getByText('No options are available.')).not.toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/overlay-preview.spec.js`

Expected: FAIL — no loading flag; "No options" shows during load.

- [ ] **Step 3: Implement OverlayPreview**

- Add loading flag; show skeleton/loading message until fetch resolves.
- Surface fetch failures with user-visible message + retry button.
- Wire real handlers (logout via backendAdapter.logout(); selection handled by owner screen) or label preview-only.
- Derive `activePath` from current route (not hardcoded).

Expected: no misleading empty states; real or labeled-preview behavior.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/overlay-preview.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 4.3: HelpSupport (trust-critical form)

**Files:**
- Modify: `frontend/src/pages/HelpSupport.jsx`
- Create: `frontend/tests/help-support.spec.js`

**Interfaces:**
- Consumes: `ValidationInput` (1.7), `Toast` (1.1), `EmptyState` (1.4)
- Produces: wired SEND REQUEST (or disabled until endpoint), `isSubmitting` disabled + success, required/aria-required, aria-invalid + aria-describedby + focus move, content-sized heights, action link for topic without one, min body size 12–14px

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/help-support.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('help support requires fields, submits, and shows success', async ({ page }) => {
  await page.goto('/help-support')
  await page.click('text=send request')
  await expect(page.getByLabel('Name')).toHaveAttribute('aria-required', 'true')
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-required', 'true')
  await expect(page.getByLabel('Message')).toHaveAttribute('aria-required', 'true')
  await page.fill('label=Name', 'Demo User')
  await page.fill('label=Email', 'demo@example.com')
  await page.fill('label=Message', 'I need help.')
  await page.click('text=send request')
  await expect(page.getByText(/request sent|success/i)).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/help-support.spec.js`

Expected: FAIL — SEND REQUEST always fails; no required attributes.

- [ ] **Step 3: Implement HelpSupport**

- Wire SEND REQUEST to real support-request endpoint (or disable/hide until one exists); `isSubmitting` disabled state; success message on completion.
- Add `required`/`aria-required` to name/email/message; `aria-invalid` on failing fields; `aria-describedby` error association; move focus to first invalid field on submit.
- Replace fixed `lg:h-[748px]` / `min-h-[244px]` with min-height + content-sized rows.
- Add action link to "Why can't I run an activity?" topic or uniform fallback.
- Raise minimum body size to 12–14px; reserve 10px for decorative kickers only.

Expected: form honest, accessible, and functional.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/help-support.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 4.4: NotFound (dead end → useful)

**Files:**
- Modify: `frontend/src/pages/NotFound.jsx`
- Create: `frontend/tests/not-found.spec.js`

**Interfaces:**
- Consumes: `EmptyState` (1.4), `useDocumentTitle` (Task 0.2)
- Produces: document title "Page not found – AktiboLMS", site search or suggested starting points, valid `activePath`, no fixed height

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/not-found.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('404 page has title and suggested starting points', async ({ page }) => {
  await page.goto('/nonexistent')
  await expect(page).toHaveTitle(/Page not found/)
  await expect(page.getByRole('link', { name: /home/i })).toBeVisible()
  await expect(page.getByRole('link', { name: /courses/i })).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/not-found.spec.js`

Expected: FAIL — no title, no suggestions.

- [ ] **Step 3: Implement NotFound**

- Set document title "Page not found – AktiboLMS".
- Add site search or suggested starting points (not just HOME/HELP).
- Pass valid `activePath` or omit prop.
- Remove fixed `min-h-[480px]`.

Expected: 404 is not a dead end.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/not-found.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 4.5: AccountSidebar (rigid + hardcoded routes)

**Files:**
- Modify: `frontend/src/components/account/AccountSidebar.jsx`
- Create: `frontend/tests/account-sidebar.spec.js`

**Interfaces:**
- Consumes: none (self-contained)
- Produces: max-height + overflow + responsive width, centralized routes + path fix, sign-out action, heading/aria-label on guidance card

- [ ] **Step 1: Write the failing test**

Create `frontend/tests/account-sidebar.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('account sidebar has sign-out and scrollable content', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('aktibo.session', JSON.stringify({
      accessToken: 'e2e-token', tokenType: 'Bearer', role: 'STUDENT',
      user: { id: 12, firstName: 'Demo', lastName: 'Student' },
    }))
  })
  await page.goto('/account')
  await expect(page.getByRole('button', { name: /sign out/i })).toBeVisible()
  await expect(page.getByRole('heading', { name: /guidance/i })).toBeVisible()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/account-sidebar.spec.js`

Expected: FAIL — no sign-out, no heading, rigid fixed dimensions.

- [ ] **Step 3: Implement AccountSidebar**

- Replace fixed `lg:h-[748px] lg:w-[288px]` with max-height + overflow handling + responsive width.
- Centralize route definitions; fix path mismatch (overview `/account-profile` vs Navbar `/account/instructor-profile`).
- Add sign-out / account-switching action.
- Add heading/`aria-label` to guidance card.

Expected: sidebar responsive, routes consistent, sign-out present.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/account-sidebar.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

## Phase 5 — Adapter/data gaps + final polish + verification

### Task 5.1: backendAdapter.js frontend-visible fixes

**Files:**
- Modify: `frontend/src/lib/backendAdapter.js`

**Interfaces:**
- Consumes: none
- Produces: 401-gated student endpoints, best-effort logout revocation, preserved HTTP status + raw body on JSON parse error

- [ ] **Step 1: 401-gate student endpoints**

Gate `getModuleLessons`/`getLessonContentBlocks`/`getLessonQuizzes` behind an active student session with the same 401 `BackendRequestError` used elsewhere (currently append `?studentId=''` when no session).

Expected: consistent sign-in prompt instead of odd backend errors.

- [ ] **Step 2: Logout revocation**

Attempt best-effort token revocation on `logout()` before clearing sessionStorage (or document as client-side only).

Expected: server-side session/token not left valid.

- [ ] **Step 3: Preserve error detail on JSON parse failure**

Preserve HTTP status and raw body when JSON parsing fails in `BackendRequestError` so UI can render server-provided messages.

Expected: server error detail not lost.

- [ ] **Step 4: Verify lint**

Run: `cd frontend && npm run lint`

Expected: oxlint exits 0.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 5.2: lessonMedia.js discriminated results

**Files:**
- Modify: `frontend/src/lib/lessonMedia.js`

**Interfaces:**
- Consumes: none
- Produces: `getLessonMedia` returns discriminated `{ kind: 'invalid' | 'unsupported' | null, ... }`; validates image extensions before `kind: 'image'`

- [ ] **Step 1: Discriminate media results**

Return a discriminated result so UI can show "invalid URL" vs "no media configured" vs unsupported.

Expected: UI can render placeholder or error appropriately.

- [ ] **Step 2: Validate image extensions**

Validate image extensions/content type before returning `kind: 'image'` (no broken images from arbitrary URLs).

Expected: no broken `` from non-image URLs.

- [ ] **Step 3: Verify lint**

Run: `cd frontend && npm run lint`

Expected: oxlint exits 0.

- [ ] **Step 4: Checkpoint**

Save all files.

---

### Task 5.3: Motion polish + reduced-motion audit

**Files:**
- Modify: `frontend/src/index.css` (motion tokens, prefers-reduced-motion coverage)
- Modify: all motion-bearing components (toasts, dialogs, skeletons, stagger reveals, filters panel)

**Interfaces:**
- Consumes: components from Phase 1
- Produces: all motion gated by `prefers-reduced-motion`; stagger extended past `nth-child(6)`; exit-before-unmount pattern everywhere; stat micro-motion

- [ ] **Step 1: Write the reduced-motion test**

Create `frontend/tests/reduced-motion.spec.js`:

```js
import { expect, test } from '@playwright/test'

test('animations are disabled under prefers-reduced-motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/courses/enroll')
  const animated = await page.evaluate(() =>
    document.querySelectorAll('[style*="animation"], [class*="animate-"]').length
  )
  expect(animated).toBe(0)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx playwright test tests/reduced-motion.spec.js`

Expected: FAIL — animation classes present under reduced motion.

- [ ] **Step 3: Gate all motion**

Ensure `animate-page-fade`, `animate-slide-down`, toast appear/dismiss, skeleton pulse, stagger reveals, filters panel all respect `prefers-reduced-motion: reduce` (instant show/hide, no overlapping layout). Extend stagger past `nth-child(6)`.

Expected: zero animated elements under reduced motion; layout intact.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx playwright test tests/reduced-motion.spec.js`

Expected: PASS.

- [ ] **Step 5: Checkpoint**

Save all files.

---

### Task 5.4: Full verification + definition of done

**Files:**
- Create: `frontend/tests/contrast-audit.spec.js`
- Create: `frontend/tests/dead-affordance.spec.js`

**Interfaces:**
- Consumes: all prior work
- Produces: sign-off evidence

- [ ] **Step 1: Contrast audit test**

Create `frontend/tests/contrast-audit.spec.js` — assert no `text-[#d1d8ee]`/hardcoded low-contrast colors remain on priority screens (proxy via computed styles or source scan).

Run: `cd frontend && npx playwright test tests/contrast-audit.spec.js`

Expected: PASS.

- [ ] **Step 2: Dead-affordance test**

Create `frontend/tests/dead-affordance.spec.js` — assert all CTAs on priority screens work or are disabled; no `document.getElementById` focus hacks.

Run: `cd frontend && npx playwright test tests/dead-affordance.spec.js`

Expected: PASS.

- [ ] **Step 3: Full lint + build**

Run: `cd frontend && npm run lint && npm run build`

Expected: oxlint exits 0; `vite build` exits 0.

- [ ] **Step 4: Full Playwright suite**

Run: `cd frontend && npm run test:e2e`

Expected: all specs green.

- [ ] **Step 5: Keyboard operability + Figma parity**

Manual verification: keyboard Tab traversal on all priority screens; contrast check against WCAG AA 4.5:1; Figma parity review against `pbwH8HfRI2LyN2nJI9IKID`.

Expected: sign-off recorded.

- [ ] **Step 6: Final checkpoint**

Save all files. Implementation complete.

---

## Self-Review

**1. Spec coverage:** Every section of the design doc maps to tasks:
- Goals/non-goals/anti-goals → encoded in Definition of Done and Review Focus.
- Constraints → Global Constraints section.
- Current-state summary → each screen task (Phases 2–4) addresses its listed issues.
- Design principles → token-first, primary/secondary hierarchy, reduced-motion, no dead affordances, keyboard-first.
- Component library plan → Phase 1 Tasks 1.1–1.8.
- Screen-by-screen remediation → Phase 2 (Tasks 2.1–2.3), Phase 3 (Tasks 3.1–3.4), Phase 4 (Tasks 4.1–4.5).
- Motion plan → Task 5.3 + reduced-motion test.
- Accessibility plan → Tasks 0.2, 2.1, 2.2, 2.3, 4.1, 4.3, 4.4, 4.5 + contrast test.
- Implementation phases → Phase 0–5 structure.
- Backend-adapter/data gaps → Tasks 5.1–5.2.
- What's left to builder → noted (copy, endpoint contracts, chart library, per-screen tests, Figma sign-off) — deliberately deferred.

No gap found.

**2. Step scan:** Each step lets the implementer write exactly one reasonable thing (one test, one implementation, one verification command). No step carries more than that. No "TBD" or "handle edge cases" lines. No function bodies except exact copy/algorithms the signature+tests don't determine.

**3. Type consistency:** Component names and signatures consistent across tasks (e.g., `DialogPrimitive` consumed by 1.3 and 4.1; `EmptyState` consumed by 2.1, 4.2, 4.4; `StatTile` consumed by 2.3, 3.4; `useToast` consumed by 1.1, 2.1, 2.2, 2.3, 3.1, 3.2, 4.2, 4.3).

**4. Review Focus:** All five failure modes have tests pinned to owning tasks:
1. Small gray text contrast → contrast-audit.spec.js (Task 5.4) + source scan (Task 0.3).
2. Dialog focus escape → dialog-focus.spec.js (Task 4.1).
3. Dead affordance → dead-affordance.spec.js (Task 5.4) + per-screen tests.
4. Token regression → token-regression.spec.js (Task 0.3).
5. Reduced-motion violation → reduced-motion.spec.js (Task 5.3).

**5. Proportion:** Plan is roughly 1:1 with the spec's task surface — it is a task decomposition, not a transcript. Code blocks are limited to tests and exact signatures/copy.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-12-08-frontend-ui-ux-implementation-plan.md`. Please review the plan. Does it capture what you want?

There is no git repository present in the AktiboLMS folder (confirmed earlier), so commit steps are checkpoints until a repository is initialized.

**Which execution approach would you prefer?**

- **Subagent-driven** — A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review. Recommended here because tasks depend on each other's interfaces (Phase 1 components feed Phases 2–4) and a shipped mistake (e.g., a broken dialog focus trap) would cascade across many screens.
- **Native** — I implement every task myself in this session, then one fresh reviewer on the most capable model checks the whole branch. Cheapest and fastest; no independent review until the end.

Which approach should we use?
