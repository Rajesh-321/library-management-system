# Library Management System

A full-stack Library Management System with a **Spring Boot (Java 25)** REST API backend secured with **JWT authentication**, and a **plain HTML / CSS / JavaScript** frontend (no build step, no npm required) that talks to it via the Fetch API. Manage books, members, and the borrow/return workflow — including automatic overdue tracking and fine calculation.

## Tech Stack

| Layer     | Technology |
|-----------|------------|
| Backend   | Java 25, Spring Boot 3.2, Spring Security, Spring Data JPA, JWT (jjwt) |
| Database  | H2 (in-memory, zero config) by default — MySQL supported |
| Frontend  | Vanilla HTML5, CSS3, JavaScript (ES6+, Fetch API) — no framework, no build tools |
| Build     | Maven (backend only — the frontend needs no build step at all) |

## Project Structure

```
library-management-system/
├── backend/                     Spring Boot REST API
│   ├── src/main/java/com/lms/
│   │   ├── config/              Security & CORS configuration
│   │   ├── controller/          REST controllers (Auth, Book, Member, Borrow)
│   │   ├── dto/                 Request/response DTOs
│   │   ├── exception/           Global exception handling
│   │   ├── model/                JPA entities
│   │   ├── repository/          Spring Data JPA repositories
│   │   └── security/            JWT filter, JWT utility, UserDetailsService
│   ├── src/main/resources/application.properties
│   └── pom.xml
└── frontend/                    Static HTML/CSS/JS site
    ├── index.html                Login page
    ├── register.html             Registration page
    ├── dashboard.html             Main app shell (single page, JS-driven views)
    ├── css/style.css
    └── js/
        ├── api.js                 Fetch wrapper + JWT handling
        ├── auth.js                 Login / register form logic
        ├── dashboard.js             Sidebar navigation + stats
        ├── books.js                  Book catalog CRUD
        ├── members.js                Member CRUD
        └── borrow.js                  Issue / return / overdue logic
```

## Prerequisites

- **Java 25** and **Maven** 3.9+ for the backend
- **Any modern browser** for the frontend — no Node.js or npm required
- A simple local static file server is recommended for the frontend (see below) rather than opening the HTML files directly with `file://`

## 1. Run the Backend

```bash
cd backend
mvn spring-boot:run
```

The API starts on **http://localhost:8080**.

By default it uses an **in-memory H2 database** — no setup required. Data resets on every restart, which is convenient for development/testing.

On first startup a default admin account is seeded automatically:

```
username: admin
password: admin123
```

An H2 web console is available at `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:lmsdb`, user `sa`, blank password) if you want to inspect the data directly.

### Switching to MySQL

1. Create the database: `CREATE DATABASE library_management_db;`
2. In `backend/src/main/resources/application.properties`, comment out the H2 block and uncomment the MySQL block, then set your username/password.
3. Re-run `mvn spring-boot:run`.

## 2. Run the Frontend

The frontend is plain static files — you just need to serve them over HTTP (not `file://`, since browsers attach `Origin: null` to `file://` requests, which some setups block for CORS). Pick whichever is easiest:

**Option A — Python (already on most systems):**
```bash
cd frontend
python3 -m http.server 5500
```
Then open **http://localhost:5500**.

**Option B — VS Code "Live Server" extension:** right-click `index.html` → "Open with Live Server".

**Option C — Node's `serve` (if you have Node installed):**
```bash
npx serve frontend -p 5500
```

The backend's CORS config (`app.cors.allowed-origins` in `application.properties`) already allows `http://localhost:5500` and `http://127.0.0.1:5500` out of the box. If you serve the frontend on a different port, add it to that comma-separated list and restart the backend.

Log in with `admin` / `admin123`, or register a new account from the login screen.

## API Overview

All endpoints are prefixed with `/api`. Protected endpoints require a header:
`Authorization: Bearer <token>`

| Method | Endpoint                    | Description                          | Auth required |
|--------|------------------------------|----------------------------------------|----------------|
| POST   | `/api/auth/register`        | Create a new user account              | No |
| POST   | `/api/auth/login`            | Log in, returns a JWT                  | No |
| GET    | `/api/books`                 | List all books (optional `?search=`)   | No (read-only) |
| POST/PUT/DELETE | `/api/books/**`     | Manage the book catalog                | Yes |
| GET    | `/api/members`               | List all members                       | Yes |
| POST/PUT/DELETE | `/api/members/**`   | Manage member records                  | Yes |
| GET    | `/api/borrow`                 | List all borrow records                | Yes |
| GET    | `/api/borrow/overdue`         | List loans past their due date         | Yes |
| GET    | `/api/borrow/member/{id}`     | Loan history for a member              | Yes |
| GET    | `/api/borrow/book/{id}`       | Loan history for a book                | Yes |
| POST   | `/api/borrow/issue`           | Issue a book to a member               | Yes |
| PUT    | `/api/borrow/{id}/return`     | Return a book, calculates fine if late | Yes |
| DELETE | `/api/borrow/{id}`            | Remove a borrow record                 | Yes |

### Example: Login

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### Example: Issue a book (authenticated)

```bash
curl -X POST http://localhost:8080/api/borrow/issue \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token from login>" \
  -d '{"bookId":1,"memberId":1}'
```

## Business Rules

- **Loan period:** 14 days from the date a book is issued.
- **Fine:** ₹5 per day (flat rate) for every day a book is returned after its due date, calculated automatically on return.
- **Availability:** a book can only be issued while `availableCopies > 0`; issuing decrements it, returning increments it back.
- **Overdue view:** any `BORROWED` record whose due date has passed and hasn't been returned shows up under "Overdue" with a live days-late count.

## Data Model

- **Book** — catalog entry with ISBN, title, author, genre, total/available copy counts
- **Member** — library member with a unique membership number and email
- **BorrowRecord** — join between Book and Member, tracking borrow/due/return dates, status (`BORROWED` / `RETURNED`), and fine amount
- **User** — login account with a `role` (`ADMIN` / `LIBRARIAN` / `MEMBER`), used only for authentication

## Notes & Next Steps

- Roles are enforced at the security-config level as a starting point; expand `SecurityConfig` for stricter per-endpoint role checks (e.g. only ADMIN/LIBRARIAN can delete records, MEMBER limited to viewing their own loans).
- Passwords are hashed with BCrypt; JWTs are signed with HS256 and expire after 24h (configurable via `jwt.expiration.ms`).
- For production, replace the `jwt.secret` value in `application.properties` with a securely generated secret, and switch to MySQL/Postgres.
- `API_BASE_URL` in `frontend/js/api.js` is hardcoded to `http://localhost:8080/api` — update it if you deploy the backend elsewhere.
