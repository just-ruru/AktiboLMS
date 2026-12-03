# AktiboLMS Backend — Teammate Setup Guide

This guide walks you through setting up the **AktiboLMS Spring Boot + MySQL backend**
on your machine after pulling the repository. It is written for the three of us
(Nnyl Jake G. Rayos, Jhon Kyle Po, Johnler Cabo) so we can all run the same
backend locally.

---

## 1. Prerequisites

You need the following installed on your machine:

| Tool | Version | Install check |
|------|---------|---------------|
| **Java (JDK)** | 17 or 21 (JDK 25 also works) | `java -version` |
| **Maven** | 3.9+ | `mvn -version` |
| **MySQL Server** | 8.0+ | `mysql --version` |
| **Git** | any recent | `git --version` |

### If you're on Windows and missing Maven or MySQL

Using **winget** (built into Windows 11):

```powershell
# Install Maven
winget install Apache.Maven

# Install MySQL (Community Installer, or use the MySQL Installer for Windows)
winget install Oracle.MySQL
```

After installing, **restart your terminal** so the new commands are on your PATH.

Verify everything:

```powershell
java -version
mvn -version
mysql --version
```

---

## 2. Clone the repository

```powershell
git clone <repo-url>
cd AktiboLMS/AktiboLMS
```

> The backend lives in the `backend/` folder at the repo root.

---

## 3. Set up the MySQL database

### Option A: MySQL is already installed and running

1. Open a terminal and log into MySQL as root:

   ```powershell
   mysql -u root -p
   ```

   (Enter your root password when prompted. If you set no password, just run `mysql -u root`.)

2. Create the database:

   ```sql
   CREATE DATABASE aktibolms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   EXIT;
   ```

3. Update `backend/src/main/resources/application.properties` if your MySQL username/password differ:

   ```properties
   spring.datasource.username=your_mysql_username
   spring.datasource.password=your_mysql_password
   ```

### Option B: You don't have MySQL yet (Windows)

Install via winget:

```powershell
winget install Oracle.MySQL
```

During installation:
- Choose **Server Only** or **Full** (Full includes Workbench, which is helpful for browsing tables).
- Set a root password you'll remember, or choose **no password** for local dev.
- Choose **MySQL 8.0**.
- Enable **legacy authentication** if prompted (optional).

After installation, start the MySQL service:

```powershell
# If installed as a Windows service, it starts automatically. Otherwise:
net start mysql80   # service name may vary
```

Then create the database as shown in Option A.

---

## 4. Build the backend

Open a terminal in the `backend/` folder:

```powershell
cd backend
mvn clean install -DskipTests
```

What this does:
- Downloads all dependencies (Spring Boot, Hibernate, MySQL connector, etc.)
- Compiles the Java source
- Packages a runnable JAR in `backend/target/`

If the build is green, you're ready to run.

---

## 5. Run the backend

From the `backend/` folder:

```powershell
mvn spring-boot:run
```

Or run the packaged JAR directly:

```powershell
java -jar target/backend-1.0.0.jar
```

You should see logs ending with something like:

```
Started AktiboLmsBackendApplication in X.XXX seconds
```

The backend is now live at:

```
http://localhost:8080
```

---

## 6. Verify the API

The backend exposes HTTP REST endpoints that can be tested independently of the frontend.

Create requests manually using an HTTP client:

| Method | Endpoint | Body (JSON) | Purpose |
|--------|----------|-------------|---------|
| `POST` | `/api/students` | `{ "studentId": "S001", "firstName": "Juan", "lastName": "Dela Cruz", "email": "juan@school.edu", "password": "password123", "description": "BSIT student" }` | Create student account |
| `GET` | `/api/students/1` | — | Get student profile by ID |
| `GET` | `/api/students` | — | List all active students |
| `PUT` | `/api/students/1` | `{ "firstName": "Juanita", ... }` | Update student profile |
| `DELETE` | `/api/students/1` | — | Deactivate student account |
| `POST` | `/api/instructors` | `{ "instructorId": "I001", "firstName": "Maria", "lastName": "Santos", "email": "maria@school.edu", "password": "password123", "description": "Instructor" }` | Create instructor profile |
| `GET` | `/api/instructors/1` | — | Get instructor profile by ID |
| `GET` | `/api/instructors` | — | List all active instructors |
| `PUT` | `/api/instructors/1` | `{ "description": "Senior Instructor" }` | Update instructor profile |
| `DELETE` | `/api/instructors/1` | — | Deactivate instructor account |

- Set `Content-Type: application/json` when sending JSON request bodies.
- Base URL: `http://localhost:8080`
- Passwords are **never returned** in responses — they are hashed with BCrypt before storage.
- Except for login, password-reset, account-registration, and API documentation routes, API requests require an `Authorization: Bearer <token>` header from `/api/auth/login`.
- Unauthenticated requests to course and learning APIs receive `401 Unauthorized`; role-restricted operations also enforce student or instructor ownership.
- Configure `JWT_SECRET` with a unique random value of at least 32 bytes. In PowerShell, generate one for the current terminal session with:

  ```powershell
  $secretBytes = New-Object byte[] 64
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($secretBytes)
  $env:JWT_SECRET = [Convert]::ToBase64String($secretBytes)
  ```

---

## 7. Project structure (backend/)

```
backend/
├── pom.xml                              # Maven build file (dependencies)
├── src/
│   ├── main/
│   │   ├── java/com/aktibolms/backend/
│   │   │   ├── AktiboLmsBackendApplication.java   # Main Spring Boot class
│   │   │   ├── config/
│   │   │   │   └── WebConfig.java                 # CORS config (frontend: localhost:5173)
│   │   │   ├── controller/
│   │   │   │   ├── StudentController.java         # /api/students CRUD
│   │   │   │   └── InstructorController.java      # /api/instructors CRUD
│   │   │   ├── entity/
│   │   │   │   ├── Student.java                   # JPA entity -> students table
│   │   │   │   └── Instructor.java                # JPA entity -> instructors table
│   │   │   ├── repository/
│   │   │   │   ├── StudentRepository.java         # Spring Data JPA repo
│   │   │   │   └── InstructorRepository.java      # Spring Data JPA repo
│   │   │   ├── service/
│   │   │   │   ├── StudentService.java            # Business logic (students)
│   │   │   │   └── InstructorService.java         # Business logic (instructors)
│   │   │   ├── security/
│   │   │   │   ├── ApiSecurityConfig.java          # Stateless JWT request authorization
│   │   │   │   ├── JwtAuthenticationFilter.java    # Validates bearer tokens
│   │   │   │   ├── JwtService.java                 # Issues and parses JWTs
│   │   │   │   ├── ApiAccess.java                  # Role and ownership checks
│   │   │   │   └── SecurityConfig.java             # BCrypt password encoder
│   │   │   ├── dto/request/
│   │   │   │   ├── StudentRequest.java
│   │   │   │   └── InstructorRequest.java
│   │   │   └── dto/response/
│   │   │       ├── StudentResponse.java           # Excludes password
│   │   │       └── InstructorResponse.java        # Excludes password
│   │   │   └── exception/
│   │   │       ├── ResourceNotFoundException.java
│   │   │       └── GlobalExceptionHandler.java
│   │   └── resources/
│   │       └── application.properties             # DB + server config
│   └── test/
├── SETUP.md                                 # This file
└── README.md                                # Backend overview
```

---

## 8. What's NOT included yet (teammate split)

Per our agreement:

| Item | Who | Status |
|------|-----|--------|
| Student CRUD | You (this backend) | ✅ Done |
| Instructor CRUD | You (this backend) | ✅ Done |
| Course entity + CRUD | Teammate | ⏳ Pending |
| Module/Subject entity + CRUD | Teammate | ⏳ Pending |
| Auth / JWT / login | Implemented | ✅ JWT login, bearer authentication, roles, and ownership checks |
| Enrollment / progress tracking | Pending | ⏳ Pending |

When your teammate adds Course/Module, they should follow the same package structure
(`entity/`, `repository/`, `service/`, `controller/`, `dto/`) so the codebase stays
consistent.

---

## 9. Common issues & fixes

| Problem | Likely cause | Fix |
|---------|--------------|-----|
| `mvn` not found | Maven not installed or not on PATH | `winget install Apache.Maven`, restart terminal |
| `CommunicationsException` / DB connection refused | MySQL not running, wrong port, or wrong credentials | Check MySQL service; verify `spring.datasource.*` in `application.properties` |
| `Access denied for user 'root'@'localhost'` | Wrong MySQL password | Update `spring.datasource.password` in `application.properties` |
| Table already exists / column mismatch | Hibernate `ddl-auto=update` schema drift | Drop and recreate `aktibolms_db`, or use `ddl-auto=create-drop` for a clean slate |
| Port 8080 already in use | Another app using 8080 | Change `server.port` in `application.properties` |
| CORS error from frontend | Frontend on different port than `localhost:5173` | Update `allowedOrigins` in `config/WebConfig.java` |

---

## 10. Next steps (after this backend is stable)

1. Add more integration tests for enrollment, published content, and instructor-course assignments.
2. Connect password-reset tokens to an email delivery provider.
3. Review authorization rules before adding additional role-protected endpoints.

---

**Questions?** Reach out to whoever owns the backend branch, or open an issue in the repo.
