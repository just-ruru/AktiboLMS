# Assignment Screenshots Document Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce the assignment submission document — screenshots of every implemented Must-Have and Should-Have requirement screen, organized exactly as the assignment instructions specify.

**Architecture:** One JSON file holds the requirement → screenshot → caption mapping. Two thin generators consume it: a Python script builds the editable DOCX (python-docx), and a Node script builds the PDF (HTML → headless Chromium via Playwright). Screenshots come from the existing Playwright capture script, already run against the Vite dev server with `VITE_ENABLE_MOCK_DATA=true`.

**Tech Stack:** React/Vite app (source of screens), Playwright (capture), python-docx (DOCX), Playwright Chromium `page.pdf()` (PDF).

**Spec:** Assignment instructions pasted by the user — organize the document as `Must-have requirement N` → `Screenshot 1`, `Screenshot 2`, …; compile in PDF format.

## Global Constraints

- Document structure must mirror the assignment instructions exactly: a heading per requirement, numbered screenshots beneath it.
- Scope is Must-Have and Should-Have requirements only. No cover page, no extra sections, no unrequested scaffolding.
- Screenshots are captured as the app actually runs today. Where a panel shows its empty state, the caption says so factually; no synthetic data is introduced and no caption claims live backend data.
- The same screenshot may appear under two requirements when it genuinely demonstrates both, with a distinct caption each time.
- Output files land next to `Assignment.docx` in the workspace root.

## Review Focus

- A caption that overstates what a screen shows (e.g. claims recorded progress where the screen shows "not available") — the document must stay faithful.
- A requirement with no screenshot, or a screenshot that does not illustrate the requirement it sits under.
- Requirement headings that drift from the assignment's wording.
- Page breaks that split a screenshot from its label or caption.
- Images scaled beyond the text column width, or scaled so small the UI is unreadable.

---

### Task 1: Content mapping

**Files:**
- Create: `frontend/scripts/assignment-content.json`

**Interfaces:**
- Consumes: the captured PNGs in `frontend/docs/screenshots/`.
- Produces: a JSON object with `title`, `group`, `sections[]`; each section has `id` (e.g. `must-1`), `label` (`Must-have requirement 1`), `title` (the requirement sentence), and `screenshots[]`; each screenshot has `title`, `file`, `caption`.

- [ ] **Step 1: Map every requirement to its screens**

Eight sections: four Must-Have, four Should-Have, using the requirement sentences from `AktiboLMS/README.md`. Assign each of the 23 requirement-relevant screens to at least one section.

- [ ] **Step 2: Write one factual caption per screenshot**

Each caption names the visible regions and states the data state truthfully (populated from the local fixture, or empty pending a backend endpoint).

- [ ] **Step 3: Verify every referenced PNG exists**

Run: `python -c "import json,os;d=json.load(open('frontend/scripts/assignment-content.json'));[print(s['file']) for sec in d['sections'] for s in sec['screenshots']]"`, then confirm each path resolves under `frontend/docs/screenshots/`.
Expected: every listed file resolves; no missing entries.

### Task 2: DOCX generator

**Files:**
- Create: `frontend/scripts/build-assignment-docx.py`

**Interfaces:**
- Consumes: `frontend/scripts/assignment-content.json` and `frontend/docs/screenshots/*.png`.
- Produces: `AktiboLMS-Assignment-Screenshots.docx` in the workspace root.

- [ ] **Step 1: Write the generator**

Letter page, 1" margins (6.5" text column). Title paragraph + one line naming the group and capture setup. For each section: page break, `Heading 1` with the literal label (e.g. `Must-have requirement 1`), an italic line with the requirement sentence, then per screenshot a bold `Screenshot N — <screen title>` line, the image at 6.5" wide (scaled down if taller than 7.5"), and an italic caption.

- [ ] **Step 2: Run it**

Run: `python frontend/scripts/build-assignment-docx.py`
Expected: prints the output path; the file exists and is non-empty.

- [ ] **Step 3: Verify the document**

Open it with python-docx and assert: section count is 8, screenshot labels run 1..N per section, and the number of inline images equals the number of screenshot entries.
Expected: all assertions pass.

### Task 3: PDF generator

**Files:**
- Create: `frontend/scripts/build-assignment-pdf.mjs`

**Interfaces:**
- Consumes: the same JSON, the same PNGs.
- Produces: `AktiboLMS-Assignment-Screenshots.pdf` in the workspace root.

- [ ] **Step 1: Write the generator**

Render the same section/label/caption structure to HTML with print CSS (A4/Letter, `@page` margins, `break-before: page` on each requirement heading, `break-inside: avoid` on each screenshot block), then use Playwright Chromium `page.pdf({ format: 'Letter', printBackground: true })`.

- [ ] **Step 2: Run it**

Run: `node frontend/scripts/build-assignment-pdf.mjs`
Expected: prints the output path; the file exists and is non-empty.

- [ ] **Step 3: Verify the PDF**

Check the page count and that no page is blank, and visually confirm the first requirement page renders heading, label, image and caption.
Expected: pages match the number of content blocks; no blank pages.

### Task 4: Final check

- [ ] **Step 1: List the deliverables**

Run: `ls -la` in the workspace root.
Expected: `AktiboLMS-Assignment-Screenshots.docx` and `AktiboLMS-Assignment-Screenshots.pdf` present alongside `Assignment.docx`.

- [ ] **Step 2: Confirm the DOCX opens cleanly**

Run the python-docx verification from Task 2 Step 3 once more against the final file.
Expected: passes.
