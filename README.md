# AktiboLMS

AktiboLMS is a web-based learning management system for creating and completing interactive course lessons. Instructors manage courses, modules, lessons, and activities; students enroll in courses, work through lesson content, complete quick checks, submit code, and track progress.

For full Windows prerequisites, MySQL setup, local secrets, first login, and troubleshooting, see the [local setup guide](./SETUP.md).

## Current architecture

```text
React frontend (Vite, :5173)
        │ JSON/HTTP API requests, JWT bearer token
        ▼
Spring Boot REST API (:8080)
        ├── Spring Security, JWT authentication and role/ownership checks
        ├── Services and Spring Data JPA repositories
        ├── MySQL database
        └── Wandbox code-execution API (code submissions)
```

The browser app calls the backend through a shared API adapter. The backend handles authentication and authorization, application workflows, persistence, and code-submission grading. It stores user and learning data in MySQL; it does not use Supabase.

### Technology

| Area | Current implementation |
|---|---|
| Frontend | React 19, JavaScript, Vite 8, React Router 7, Tailwind CSS |
| Code editor | Monaco Editor |
| Backend | Java 25, Spring Boot 4.1.2, Maven |
| API and persistence | Spring MVC REST endpoints, Spring Data JPA, Hibernate |
| Database | MySQL 8 for the application; H2 for backend tests |
| Authentication | Spring Security, stateless JWT bearer tokens, BCrypt password hashing |
| Code execution | Backend submissions to Wandbox; expected-output comparison is used for grading |

Hibernate updates the development schema at startup, and the backend also has custom schema-migration runners. Flyway is not used.

## Implemented functionality

- Student and instructor registration/login with role-aware access controls.
- Course discovery and enrollment, including enrollment codes when required.
- Instructor management of course sections, modules, lessons, quizzes, and ordered lesson activities, with draft preview and publishing.
- Lesson activities for text, images, video, code, and quick checks.
- Student lesson access controls, progress tracking, quiz attempts, and code-submission results.
- Instructor course analytics and learner progress views.

Code activities are submitted by the backend to Wandbox for execution. A successful result is graded against the activity's expected output. If the external runner is unavailable, the submission fails; the frontend's optional local preview is static and does not execute code locally. The current service calls Wandbox directly; the `CODE_RUNNER_URL` example property is not currently wired into that service.

On startup, the backend seeds the sample courses CSIT001 Information Management, CSIT002 Data Analytics, and CSIT003 Java Programming OOP when they are not already present. Disable seeding with `SAMPLE_DATA_ENABLED=false`.

## Run locally

The backend and frontend run in separate PowerShell terminals. Complete the database and backend configuration in the [local setup guide](./SETUP.md) first.

**Terminal 1 — backend** (from the repository root):

```powershell
Set-Location .\backend
mvn.cmd test
mvn.cmd spring-boot:run
```

**Terminal 2 — frontend** (from the repository root):

```powershell
Set-Location .\frontend
npm.cmd ci
npm.cmd run dev
```

Vite normally serves the frontend at <http://localhost:5173>; the backend API is at <http://localhost:8080>. The frontend's `VITE_API_BASE_URL` defaults to the local backend URL. See the setup guide for required MySQL credentials and JWT configuration.

## Checks and API documentation

Run frontend checks from `frontend/`:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run test:e2e
```

Run backend tests from `backend/`:

```powershell
mvn.cmd test
```

Backend tests use embedded H2 and do not require a running MySQL server. The API documentation is served by the backend at <http://localhost:8080/swagger-ui.html> while the backend is running.

## Repository layout

```text
backend/   Spring Boot application, tests, and backend startup scripts
frontend/  React application, browser tests, and Vite configuration
SETUP.md   Complete Windows local setup guide
```
