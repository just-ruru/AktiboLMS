# Backend & Frontend Optimization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve AktiboLMS runtime performance and code health without changing API contracts, auth/security, or dependencies: Phase A tunes backend data access (N+1 queries, eager fetching, Hibernate batching); Phase C removes frontend/backend unused imports and deduplicates repeated CRUD wrappers.

**Architecture:** Two independent phases sharing global constraints. Phase A touches only backend `service/`/`repository/`/entity files plus `application.properties`; verified by `mvn compile` + `mvn test` (H2). Phase C touches only frontend `src/` files; verified by `npm run build` + `npm run lint` + Playwright. Neither phase changes API contracts, security, or `.env`/secrets files.

**Tech Stack:** Spring Boot 4.1.2, Java 25, Maven, Spring Data JPA, H2 (tests) / MySQL (dev); React 18 + Vite + JSX, Tailwind, oxlint, Playwright.

**Spec:** This plan is the spec. Project context: `AktiboLMS/README.md`, `SETUP.md`, `PROJECT_STATUS_HANDOUT.md`, `docs/frontend-implementation.md`.

## Global Constraints

- Do NOT change API contracts, request/response DTOs, or endpoint paths.
- Do NOT touch auth/security files (`ApiSecurityConfig.java`, `SecurityConfig.java`, `JwtService.java`, `JwtAuthenticationFilter.java`, `ApiAccess.java`) unless a finding is strictly data-access and even then prefer service/repository.
- Do NOT add new dependencies to `pom.xml` or `package.json`.
- Do NOT modify `.env.local`, `.env.example`, `application.properties` secrets, or any secret values.
- Keep `mvn compile` + `mvn test` green after Phase A; keep `npm run build` + `npm run lint` + Playwright green after Phase C.
- Java version floor: 25. Maven: 3.9+. Node: 22 LTS.

## Review Focus

These are the failure modes no task's tests directly exercise but are most likely to bite a person using this software:

1. **Lazy-loading outside an open transaction** — adding `JOIN FETCH`/`@EntityGraph` to a collection that is then serialized while the session is closed can trigger `LazyInitializationException`. Pin with: every newly eager-fetched relationship must be fetched within the same `@Transactional` service method that returns it.
2. **H2 vs MySQL dialect divergence** — indexes and batch-fetch hints tested on H2 may not translate to MySQL. Pin with: document any MySQL index recommendation separately; do not add schema SQL that H2 tests cannot run.
3. **Frontend wrapper signature drift** — deduplicating `backendAdapter.js` CRUD wrappers must keep every existing named export and its parameter/return shape identical. Pin with: `npm run lint` + `npm run build` must pass; every existing caller must compile unchanged.
4. **Dead removal of still-used imports** — deleting an import that is referenced elsewhere breaks the build. Pin with: `npm run build` / `mvn compile` must pass after each removal batch.
5. **Piston runner 401/403** — unrelated to optimization; do not attempt to "fix" the external runner auth. Pin with: no task touches code-execution auth.

---

### Phase A: Backend data-access performance

#### Task A1: Establish backend baseline

**Files:**
- Test: run `mvn test` in `backend/`

**Interfaces:**
- Consumes: none
- Produces: confirmed baseline of 59-60 tests passing, compile clean

- [ ] **Step 1: Run `mvn test` in `backend/`**

Run: `mvn test` (working directory `backend/`)
Expected: BUILD SUCCESS, ~59-60 tests pass, 0 failures, 0 errors

- [ ] **Step 2: Record baseline**

Record test count and any warnings. This is the reference for Phase A verification.

#### Task A2: Audit service layer for N+1 queries

**Files:**
- Modify: `backend/src/main/java/com/aktibolms/backend/service/*.java` (audit only, no code yet)

**Interfaces:**
- Consumes: current service implementations and their repository calls
- Produces: a written list of (service method, repository call, relationship) candidates for eager fetching

- [ ] **Step 1: Read each service method and identify loops or per-item repository fetches**

Read: `CourseService.java`, `CourseModuleService.java`, `LessonService.java`, `LessonContentBlockService.java`, `QuizService.java`, `StudentService.java`, `StudentProgressService.java`, `LessonProgressService.java`, `CodeSubmissionService.java`, `ProgressService.java`, `EnrollmentService.java`, `InstructorService.java`, `CourseAssignmentService.java`, `AuthService.java`

Look for: a method that fetches a parent entity then iterates calling `repository.findByParentId(...)` (or similar) per child; `@OneToMany`/`@ManyToOne` fields accessed without fetch join.

- [ ] **Step 2: Record candidate list**

Write down each candidate as `Service.method → Repository.method → relationship field`. This list owns Task A3's changes.

#### Task A3: Add eager fetching where collections are accessed

**Files:**
- Modify: `backend/src/main/java/com/aktibolms/backend/service/*.java`
- Modify: `backend/src/main/java/com/aktibolms/backend/entity/*.java` (only if adding `@EntityGraph`/`@NamedEntityGraph`)

**Interfaces:**
- Consumes: candidate list from Task A2
- Produces: service methods that fetch related collections in a single query via `JOIN FETCH` in repository query methods or `@EntityGraph` on repository methods

- [ ] **Step 1: For each candidate, add `JOIN FETCH` to the repository query method or `@EntityGraph` to the service call**

Choose per candidate: if the repository already has a custom query, add `JOIN FETCH <relationship>`; otherwise add `@EntityGraph` on the repository method or use `EntityGraph` via `EntityGraph`/`javax.persistence` hint. Keep all changes within `@Transactional` service methods.

- [ ] **Step 2: Run `mvn compile`**

Run: `mvn compile` (working directory `backend/`)
Expected: BUILD SUCCESS

- [ ] **Step 3: Run `mvn test`**

Run: `mvn test` (working directory `backend/`)
Expected: BUILD SUCCESS, same test count as baseline, 0 failures

- [ ] **Step 4: Commit**

```bash
git add backend/src/main/java/com/aktibolms/backend/service/ backend/src/main/java/com/aktibolms/backend/entity/ backend/src/main/java/com/aktibolms/backend/repository/
git commit -m "perf(backend): eager-fetch relationships to avoid N+1 queries"
```

#### Task A4: Review Hibernate/application.properties tuning

**Files:**
- Modify: `backend/src/main/resources/application.properties` (local dev config only, no secrets)

**Interfaces:**
- Consumes: current `application.properties` contents
- Produces: safe Hibernate tuning additions (e.g. `spring.jpa.properties.hibernate.default_batch_fetch_size`) with no secret values

- [ ] **Step 1: Read `application.properties`**

Read: `backend/src/main/resources/application.properties` (and `.example` if present)

Note current Hibernate/datasource settings. Do not touch `app.jwt.secret`, datasource password, or any secret.

- [ ] **Step 2: Add safe batch-fetch size if absent**

If `spring.jpa.properties.hibernate.default_batch_fetch-size` is not set, add a conservative value (e.g. `20`) under a comment marking it as local-dev tuning. Do not change any secret or credential line.

- [ ] **Step 3: Run `mvn test`**

Run: `mvn test` (working directory `backend/`)
Expected: BUILD SUCCESS, same test count as baseline, 0 failures

- [ ] **Step 4: Commit**

```bash
git add backend/src/main/resources/application.properties
git commit -m "perf(backend): add Hibernate batch fetch tuning for local dev"
```

---

### Phase C: Code health — unused imports & CRUD deduplication

#### Task C1: Establish frontend baseline

**Files:**
- Test: run `npm run build` and `npm run lint` in `frontend/`

**Interfaces:**
- Consumes: none
- Produces: confirmed baseline of passing build, lint, and Playwright suite

- [ ] **Step 1: Run `npm run build` and `npm run lint`**

Run: `npm run build` then `npm run lint` (working directory `frontend/`)
Expected: both pass

- [ ] **Step 2: Run Playwright suite**

Run: `npm run test:e2e` (or `npx playwright test`) in `frontend/`
Expected: 11 tests pass

- [ ] **Step 3: Record baseline**

Record build/lint status and test count as reference for Phase C verification.

#### Task C2: Remove unused imports in frontend

**Files:**
- Modify: `frontend/src/**/*.jsx` and `frontend/src/**/*.js` (one file per batch)

**Interfaces:**
- Consumes: current import lists in each source file
- Produces: files with unused imports removed, identical runtime behavior

- [ ] **Step 1: Identify unused imports per file**

Run oxlint or inspect each file under `frontend/src/pages/`, `frontend/src/components/`, `frontend/src/lib/` for imported-but-unused identifiers.

- [ ] **Step 2: Remove unused imports, one file per edit**

Edit each file, deleting only the unused import lines. Do not reorder or rewrite anything else.

- [ ] **Step 3: Run `npm run build` and `npm run lint`**

Run: `npm run build` then `npm run lint` (working directory `frontend/`)
Expected: both pass

- [ ] **Step 4: Commit**

```bash
git add frontend/src/
git commit -m "chore(frontend): remove unused imports"
```

#### Task C3: Remove unused imports in backend

**Files:**
- Modify: `backend/src/main/java/com/aktibolms/backend/**/*.java`

**Interfaces:**
- Consumes: current import lists in each Java file
- Produces: files with unused imports removed, identical runtime behavior

- [ ] **Step 1: Identify unused imports per file**

Inspect controller/service/repository/entity/config files for unused `import` statements.

- [ ] **Step 2: Remove unused imports, one file per edit**

Delete only unused import lines. Do not touch security/auth files or DTO contracts.

- [ ] **Step 3: Run `mvn compile` and `mvn test`**

Run: `mvn compile` then `mvn test` (working directory `backend/`)
Expected: BUILD SUCCESS, same test count, 0 failures

- [ ] **Step 4: Commit**

```bash
git add backend/src/main/java/
git commit -m "chore(backend): remove unused imports"
```

#### Task C4: Deduplicate repeated CRUD wrappers in backendAdapter.js

**Files:**
- Modify: `frontend/src/lib/backendAdapter.js`

**Interfaces:**
- Consumes: current `backend` export object and all its callers across `frontend/src/`
- Produces: same named exports with identical signatures; internally reduced repetition where two or more wrappers share the same request shape

- [ ] **Step 1: Survey wrapper duplication**

Read `frontend/src/lib/backendAdapter.js` and list wrapper functions that repeat the same `sendRequest(...)` + `readJson` + `if (!response.ok)` + `throw new BackendRequestError(...)` pattern with nearly identical bodies.

- [ ] **Step 2: Extract a shared helper for the common request/throw pattern**

Add one internal helper (not exported) that encapsulates `sendRequest` + json read + error throw, keeping all existing exported names and signatures byte-for-byte identical in behavior.

- [ ] **Step 3: Rewrite wrappers to use the helper**

Refactor the identified wrappers to call the helper. Every exported function name, parameter order, return value, and error message must remain unchanged.

- [ ] **Step 4: Run `npm run build`, `npm run lint`, Playwright**

Run: `npm run build`, `npm run lint`, `npm run test:e2e` (working directory `frontend/`)
Expected: all pass; Playwright 11 tests pass

- [ ] **Step 5: Commit**

```bash
git add frontend/src/lib/backendAdapter.js
git commit -m "chore(frontend): deduplicate CRUD request wrappers in backendAdapter"
```

#### Task C5: Check for duplicate constants / dead code paths

**Files:**
- Modify: `frontend/src/**` and `backend/src/main/java/**` (only if clear dead code found)

**Interfaces:**
- Consumes: findings from Tasks C2/C3/A2
- Produces: removal of clearly duplicated constants or unreachable code, if any exists; otherwise a documented "none found" note

- [ ] **Step 1: Scan for duplicate constants and dead code**

Search frontend and backend for duplicated string/number constants and obvious unreachable blocks (e.g. code after `return`/`throw`).

- [ ] **Step 2: Remove only unambiguous duplicates/dead code**

Edit files, removing only code that is provably unused. Do not remove anything that could be conditionally used.

- [ ] **Step 3: Verify both sides**

Run: `mvn compile` + `mvn test` (backend) and `npm run build` + `npm run lint` (frontend)
Expected: all green

- [ ] **Step 4: Commit**

```bash
git add frontend/src/ backend/src/main/java/
git commit -m "chore: remove duplicate constants and dead code"
```

---

## Self-Review

1. **Spec coverage:** The request was "full understanding on the project's file structure and optimize." The understanding was delivered in the conversation (structure map above). Optimization = Phase A (backend data access) + Phase C (code health). Every goal has a task.
2. **Step scan:** Each step is one action with a checkable result (command + expected output). No step carries "TBD" or "handle edge cases."
3. **Type consistency:** Interfaces reference exact file paths and names used by neighboring tasks (e.g. `backendAdapter.js` export names match Task C4's helper constraint).
4. **Review Focus:** Each of the five failure modes has a pinning task (A3 for lazy-loading, A4 for H2/MySQL, C4 for wrapper signatures, C2/C3 for import removal, A4/A5 for Piston untouched).
5. **Proportion:** Plan length is proportionate to the two-phase optimization; code blocks appear only where exact commands/signatures are needed.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-12-08-backend-frontend-optimization.md`.

Please review the plan. Does it capture what you want, and which execution approach should we use?

- **Subagent-driven** — A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review.
- **Native** — I implement every task myself in this session, then one fresh reviewer on the most capable model checks the whole branch. Cheapest and fastest; no independent review until the end.

For this plan I recommend **Native**, because the tasks are small, independent within each phase, and the interfaces are pinned exactly in the plan — so a single reviewer at the end is sufficient and cheaper. Does the plan capture what you want, and shall I proceed with Native execution?