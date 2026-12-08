# AktiboLMS Backend

Spring Boot 4.1.2 + MySQL backend for the AktiboLMS project (Interactive Learning Management System).

## Stack

| Layer | Technology |
|-------|------------|
| Language | Java 25 |
| Framework | Spring Boot 4.1.2 |
| Data | Spring Data JPA + Hibernate |
| Database | MySQL 8.x |
| Build | Maven |
| Authentication | Stateless JWT bearer tokens with Spring Security |
| Password hashing | BCrypt |
| CORS | Browser-independent origin allowlist; defaults to `http://localhost:5173` |

## Setup and run

Follow the repository's [full local setup guide](../SETUP.md) for MySQL
Workbench database creation, local datasource configuration, JWT secret
generation, and instructions to run both the backend and frontend. The backend
uses Java 25 and requires a valid `JWT_SECRET` to start.

To run backend tests from this directory:

```powershell
mvn.cmd test
```

## API endpoints

### Students (`/api/students`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/students` | Create student account |
| GET | `/api/students/{id}` | Get student profile by ID |
| GET | `/api/students` | List all active students |
| PUT | `/api/students/{id}` | Update student profile |
| DELETE | `/api/students/{id}` | Deactivate student account (soft delete) |

### Instructors (`/api/instructors`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/instructors` | Create instructor profile |
| GET | `/api/instructors/{id}` | Get instructor profile by ID |
| GET | `/api/instructors` | List all active instructors |
| PUT | `/api/instructors/{id}` | Update instructor profile |
| DELETE | `/api/instructors/{id}` | Deactivate instructor account (soft delete) |

### Courses (`/api/courses`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/courses/{courseId}` | Get a published course |
| GET | `/api/courses` | List published courses for the student catalogue |
| GET | `/api/courses/manage` | Instructor: list draft and published courses |
| GET | `/api/courses/manage/{courseId}` | Instructor: get a draft or published course |
| PUT | `/api/courses/{courseId}` | Update course details and status |
| DELETE | `/api/courses/{courseId}` | Archive a course |
| POST | `/api/courses/{courseId}/assignments` | Assign an instructor for a semester and academic year |
| GET | `/api/courses/{courseId}/assignments` | List active instructor assignments |
| DELETE | `/api/courses/{courseId}/assignments/{assignmentId}` | Remove an instructor assignment |
| POST | `/api/courses/assignments` | Create the authenticated instructor's course-section assignment |

The course catalog is populated from the predefined sample courses. Instructors choose a published course and section; the backend assigns the current instructor automatically. Assignment JSON uses `courseId`, `section`, `semester`, and `academicYear`.

### Modules (`/api/courses/{courseId}/modules`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/courses/{courseId}/modules` | Create a module |
| GET | `/api/courses/{courseId}/modules` | Student: list published modules of a published course |
| GET | `/api/courses/{courseId}/modules/manage` | Instructor: list draft and published modules |
| GET | `/api/courses/{courseId}/modules/{moduleId}` | Get a published module |
| PUT | `/api/courses/{courseId}/modules/{moduleId}` | Update a module |
| DELETE | `/api/courses/{courseId}/modules/{moduleId}` | Unpublish and archive a module |

Module JSON uses `moduleTitle`, `sequenceOrder`, and `published`. Sequence order must be unique within its course.

### Activities

Lesson content blocks and quizzes use a `published` flag. Instructors can list
all activity states at `/api/courses/{courseId}/modules/{moduleId}/blocks/manage`
and `/api/courses/{courseId}/modules/{moduleId}/quizzes/manage`; quiz updates use
`PUT /api/courses/{courseId}/modules/{moduleId}/quizzes/{quizId}`. Student-facing
activity reads return published items only, and draft courses or modules are
hidden from those reads.

## Notes

- Authentication is provided by JWT bearer tokens through `/api/auth/login`.
- CORS checks the frontend origin (scheme, host, and port), not the browser vendor.
  Add other frontend origins as a comma-separated `CORS_ALLOWED_ORIGINS` value;
  keep the allowlist specific because authenticated API requests allow credentials.
- Course, module, student, instructor, enrollment, and learning endpoints require a valid bearer token; login, password reset, account registration, and API documentation routes are public.
- Student and instructor mutations enforce ownership and role checks.
- Password-reset delivery requires a configured mail provider.
- Courses and modules are archived rather than hard-deleted, preserving their IDs for future enrollment and progress records.
