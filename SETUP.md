# AktiboLMS: Local Setup Guide

This guide covers a complete local setup on Windows using PowerShell, MySQL
Workbench, the Spring Boot backend, and the React frontend.

## 1. Project stack

| Component | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Java 25, Spring Boot 4.1.2, Maven |
| Database | MySQL 8 |
| API authentication | Spring Security with JWT bearer tokens |

The repository root contains the `backend/` and `frontend/` folders. Run the
backend and frontend in separate terminals.

## 2. Prerequisites

Install the following:

- Git
- JDK 25
- Maven 3.9 or newer
- MySQL Server 8 and MySQL Workbench
- Node.js 22 LTS (includes npm)

Open PowerShell and verify the tools are available:

```powershell
git --version
java -version
mvn.cmd -version
mysql --version
node --version
npm.cmd --version
```

The backend targets Java 25. If Maven reports an unsupported Java version, make
sure `java -version` resolves to JDK 25.

## 3. Clone the repository

```powershell
git clone https://github.com/just-ruru/AktiboLMS.git
Set-Location .\AktiboLMS
```

Confirm that the repository root contains both project folders:

```powershell
Get-ChildItem
```

You should see `backend` and `frontend`. Do not run frontend npm commands from
the repository root; the frontend `package.json` is inside `frontend/`.

## 4. Create the MySQL database in Workbench

1. Start MySQL Server.
2. Open MySQL Workbench and connect to your local server, usually `localhost:3306`.
3. Open a new SQL tab.
4. Run the following SQL, replacing the sample password with a strong local
   password of your choice:

```sql
CREATE DATABASE IF NOT EXISTS aktibolms_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'aktibolms_app'@'localhost'
  IDENTIFIED BY 'REPLACE_WITH_A_STRONG_LOCAL_PASSWORD';

GRANT ALL PRIVILEGES ON aktibolms_db.* TO 'aktibolms_app'@'localhost';
FLUSH PRIVILEGES;
```

If you already created this MySQL user with another password, update it with:

```sql
ALTER USER 'aktibolms_app'@'localhost'
  IDENTIFIED BY 'REPLACE_WITH_A_STRONG_LOCAL_PASSWORD';
```

Refresh the Workbench **Schemas** panel and confirm `aktibolms_db` appears.
Use the same database username and password in the backend configuration below.

## 5. Configure the backend

The local backend configuration file is:

```text
backend/src/main/resources/application.properties
```

This file is intentionally ignored by Git because it can contain credentials.
Create it if it does not exist, or update your existing local copy. Do not commit
database passwords or JWT secrets.

Use the following as a starting point, replacing the database password:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/aktibolms_db?createDatabaseIfNotExist=true
spring.datasource.username=aktibolms_app
spring.datasource.password=REPLACE_WITH_A_STRONG_LOCAL_PASSWORD
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver

spring.jpa.hibernate.ddl-auto=update
server.port=8080

app.jwt.secret=${JWT_SECRET}
app.jwt.expiration-minutes=120
app.cors.allowed-origins=http://localhost:5173
```

`spring.jpa.hibernate.ddl-auto=update` lets Hibernate create or update the
development schema when the backend starts. Keep database credentials and
JWT secrets local.

### Generate a JWT secret

The backend refuses missing, short, or known placeholder JWT secrets. In the
PowerShell window that you will use to start the backend, generate a random
secret:

```powershell
$secretBytes = New-Object byte[] 64
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($secretBytes)
$env:JWT_SECRET = [Convert]::ToBase64String($secretBytes)
```

Keep using that same terminal session to start the backend. If you generate a
different secret later, existing login tokens will stop working and users will
need to sign in again.

## 6. Build and start the backend

In the first PowerShell terminal, from the repository root:

```powershell
Set-Location .\backend
mvn.cmd test
mvn.cmd spring-boot:run
```

The tests use an embedded H2 database; MySQL does not need to be running for
`mvn.cmd test`. MySQL must be running for the application itself.

On the first normal backend startup, AktiboLMS idempotently adds three published
sample courses when their course codes are not already present:
CSIT001 Information Management, CSIT002 Data Analytics, and CSIT003 Java
Programming OOP. Each includes a short lesson and quick check; the analytics
and Java examples also include runnable code activities. The seed does not
overwrite courses that already use those codes. Set
`app.sample-data.enabled=false` (or `SAMPLE_DATA_ENABLED=false`) in the local
backend configuration to disable this sample data.

Wait for the Spring Boot startup message. The backend API will be available at:

```text
http://localhost:8080
```

Leave this terminal open while using the application. Stop the backend with
`Ctrl+C`.

## 7. Configure, build, and start the frontend

Open a second PowerShell terminal at the repository root:

```powershell
Set-Location .\frontend
```

The frontend defaults to the backend at `http://localhost:8080`. To use the
provided example configuration, create `.env.local` if you do not already have
one:

```powershell
if (-not (Test-Path .env.local)) {
  Copy-Item .env.example .env.local
}
```

Install the exact dependencies from the lockfile, then start Vite:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the address printed by Vite, normally:

```text
http://localhost:5173
```

To check the frontend without starting the development server:

```powershell
npm.cmd run lint
npm.cmd run build
```

## 8. First login and API access

1. Open the frontend at `http://localhost:5173`.
2. Create a student account using **Register**.
3. Sign in with that account. The student course dashboard should open.
4. Instructor pages require an instructor account. If one has not been provided,
   an instructor profile can be created through the public `POST /api/instructors`
   registration endpoint.

Course, module, student, instructor, enrollment, and learning API requests require
a valid JWT bearer token. Login, account registration, password-reset endpoints,
and API documentation are public. The frontend redirects signed-out users from
student or instructor routes to login; it also checks that the account role
matches the workspace. The backend independently enforces authentication and
role/ownership restrictions, so a frontend redirect is not the security
boundary.

For a quick API check, open a third PowerShell terminal:

```powershell
# Without a token, this should return HTTP 401.
curl.exe -i http://localhost:8080/api/courses
```

To sign in and request the course list with a token:

```powershell
$loginBody = @{
  email = 'YOUR_ACCOUNT_EMAIL'
  password = 'YOUR_ACCOUNT_PASSWORD'
} | ConvertTo-Json

$login = Invoke-RestMethod `
  -Method Post `
  -Uri 'http://localhost:8080/api/auth/login' `
  -ContentType 'application/json' `
  -Body $loginBody

$headers = @{ Authorization = "Bearer $($login.accessToken)" }
Invoke-RestMethod -Uri 'http://localhost:8080/api/courses' -Headers $headers
```

An authenticated account with the wrong role receives HTTP `403` for
role-restricted operations. A missing, invalid, or expired token receives
HTTP `401`.

## 9. Common problems

| Symptom | Check |
|---|---|
| `npm` cannot find `package.json` | Change to the `frontend/` folder before running npm commands. |
| `npm ci` says no lockfile exists | Make sure you are in `frontend/`, where `package-lock.json` is stored. |
| Backend cannot connect to MySQL | Confirm MySQL Server is running, the schema exists, and the local datasource username/password match Workbench. |
| `Access denied for user` | Recheck the MySQL account and grants in Workbench; verify `spring.datasource.username` and `spring.datasource.password`. |
| Backend reports an invalid or missing JWT secret | Generate `JWT_SECRET` in the same PowerShell session before running `mvn.cmd spring-boot:run`. |
| API calls fail with connection refused | Start the backend and check that it is listening on port 8080. |
| API returns `401 Unauthorized` | Sign in again; confirm the frontend is using the expected backend URL and the backend has the current JWT secret. |
| API returns `403 Forbidden` | The account is authenticated but lacks the role or ownership required for that operation. |
| CORS errors | CORS is browser-independent; the frontend origin (scheme, host, and port) must match. Keep the frontend at `http://localhost:5173`, or set `CORS_ALLOWED_ORIGINS` to a comma-separated list of the exact frontend origins. |
| Port 8080 or 5173 is already in use | Stop the other process or change the corresponding backend/Vite port. |

## 10. Keep local secrets out of Git

The backend `application.properties` and frontend `.env.local` files are local
configuration and should stay untracked. Check the Git ignore rule with:

```powershell
git check-ignore -v backend/src/main/resources/application.properties
git status --short
```

Review `git status` before staging. Do not use `git add .` when local
configuration files or other untracked work should be excluded.
