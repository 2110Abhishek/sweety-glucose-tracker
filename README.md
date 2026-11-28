# Sweety – Blood Glucose Tracker

## 1. Project Overview

Sweety is a full-stack blood glucose tracking web application built with React, Node.js, Express, and PostgreSQL. It enables individuals to securely register, sign in, record up to four blood glucose readings per day across defined meal/time slots, manage their historical log, and view daily, month-to-date, and previous-month summary reports.

> **Disclaimer:** Sweety is intended strictly for personal record keeping. It does not provide medical diagnosis, clinical advice, or treatment recommendations.

## 2. Features

- **Secure Account Authentication**: Registration and login using `bcrypt` password hashing and `HttpOnly` JWT session cookies.
- **Daily Blood Glucose Logging**: Record readings (`40–600 mg/dl`, integer only) across four daily time slots:
  - `MORNING_FASTING` — Morning (fasting)
  - `AFTER_BREAKFAST` — After breakfast
  - `AFTER_LUNCH` — After lunch
  - `AFTER_DINNER` — After dinner
- **Strict Validation & Constraints**: Rejects empty values, decimals, out-of-range readings, future dates (in `Asia/Kolkata`), and duplicate slot entries per day—enforced in both the backend and PostgreSQL.
- **Full Reading Management**: View, filter by date, paginate (`?page=1&limit=20`), add, edit (with revalidation), and delete readings (with confirmation dialog).
- **PostgreSQL-Powered Reports & Trend Chart**: Single-endpoint reporting for:
  - **Daily Report** (highest, lowest, average, count, and slot-ordered readings)
  - **Month-to-Date Report** (1st of selected month through selected date) + SVG monthly line chart
  - **Previous-Month Report** (full previous calendar month, handling varying month lengths, leap years, and January-to-December transitions)
- **Redis Caching & BullMQ Reminders**: Optional Redis caching for report queries (invalidated automatically when readings change) and a BullMQ daily reminder job logging patients with fewer than 4 readings.
- **Doctor Role & Portal**: Doctor accounts can manage assigned patients and view read-only patient glucose reports.
- **Responsive UI**: Light-theme dashboard with desktop sidebar, collapsible tablet/mobile drawer, and responsive table/card views.

## 3. Technology Stack

- **Frontend**: React 18, Vite, React Router, Axios, Plain CSS
- **Backend**: Node.js, Express.js, Zod, JWT (`jsonwebtoken`), `bcrypt`, Helmet, CORS, `express-rate-limit`, `ioredis`, `bullmq`
- **Database & Cache**: PostgreSQL (`pg`), Redis (optional for cache & BullMQ)
- **Testing**: Jest + Supertest (backend), Vitest + React Testing Library (frontend)

## 4. Application Screenshots

Place captured screenshots in the `screenshots/` directory (for example, `login.png`, `dashboard.png`, `readings.png`, `reports.png`) after running the application locally.

## 5. Architecture Overview

Sweety follows a layered monorepo architecture:

- **Frontend (`client/`)**:
  - `pages/` (`LoginPage`, `RegisterPage`, `DashboardPage`, `ReadingsPage`, `ReportsPage`)
  - `components/` (`Navbar`, `Sidebar`, `StatCard`, `ReadingForm`, `ReadingTable`, `ReadingCard`, `DateSelector`, `ConfirmDialog`, `EmptyState`, `ErrorMessage`)
  - `context/` & `services/` (`AuthContext`, Axios client with credentials, `authService`, `readingService`, `reportService`)
- **Backend (`server/`)**:
  - `routes/` -> `middleware/` (`authMiddleware`, `validateRequest`, `csrfOriginCheck`, `errorHandler`) -> `controllers/` -> `services/` -> `repositories/` -> PostgreSQL
  - All reading and report queries are parameterized and scoped to `req.user.id`.
  - PostgreSQL `DATE` values (OID `1082`) are parsed as `YYYY-MM-DD` strings to avoid timezone shifts.

## 6. Database Schema

The database consists of two tables defined in [001_initial_schema.sql](server/database/migrations/001_initial_schema.sql):

- **`users`**: `id` (UUID PK), `name` (`VARCHAR(100)`), `email` (`VARCHAR(255)`, unique case-insensitive index on `LOWER(email)`), `password_hash`, `created_at`, `updated_at`.
- **`readings`**: `id` (UUID PK), `user_id` (UUID FK -> `users(id)` `ON DELETE CASCADE`), `reading_date` (`DATE`), `time_slot` (`glucose_time_slot` ENUM), `value` (`INTEGER` `CHECK (value BETWEEN 40 AND 600)`), `created_at`, `updated_at`, and `CONSTRAINT unique_user_date_slot UNIQUE (user_id, reading_date, time_slot)`.

## 7. Prerequisites

- Node.js 18+ (tested with Node 24)
- npm 9+
- PostgreSQL 14+

## 8. Installation Instructions

```bash
git clone <your-repo-url>
cd sweety-glucose-tracker
npm run install:all
```

## 9. PostgreSQL & Docker Setup

You can run the full stack (`postgres`, `redis`, `server`, and `client`) with Docker Compose:

```bash
docker compose up --build -d
```

Or use a local PostgreSQL installation and create separate databases for development and automated testing:

```sql
CREATE DATABASE sweety_db;
CREATE DATABASE sweety_test_db;
```

## 10. Environment Configuration

Copy the `.env.example` files and fill in your local values:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Backend (`server/.env`):

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:password@localhost:5432/sweety_db
TEST_DATABASE_URL=postgresql://postgres:password@localhost:5432/sweety_test_db
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
BCRYPT_ROUNDS=12
CLIENT_URL=http://localhost:5173
APP_TIMEZONE=Asia/Kolkata
```

Frontend (`client/.env`):

```env
VITE_API_URL=http://localhost:5000/api
```

## 11. Database Migration Instructions

Run the initial schema migration against `DATABASE_URL`:

```bash
npm run migrate
```

To apply the schema to the test database as well (PowerShell):

```powershell
$env:DATABASE_URL="postgresql://postgres:password@localhost:5432/sweety_test_db"; npm run migrate
```

## 12. Seed Data Instructions

Populate the idempotent demo account and sample readings:

```bash
npm run seed
```

Running `npm run seed` more than once will safely skip already-created records.

## 13. Running the Backend

```bash
npm run dev:server
```

The API server runs at `http://localhost:5000`.

## 14. Running the Frontend

```bash
npm run dev:client
```

The React app runs at `http://localhost:5173`.

## 15. Running Tests

Run unit tests (no database required):

```bash
npm --prefix server test -- tests/unit.test.js
```

Run the full backend test suite (requires `TEST_DATABASE_URL` with migrations applied):

```bash
npm test
```

Run the frontend React Testing Library tests:

```bash
npm run test:client
```

## 16. API Documentation

Base URL: `http://localhost:5000/api`

### Authentication

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | No | Create account and set JWT cookie |
| `POST` | `/auth/login` | No | Authenticate user and set JWT cookie |
| `POST` | `/auth/logout` | No | Clear JWT session cookie |
| `GET` | `/auth/me` | Yes | Return authenticated user profile |

### Glucose Readings

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/readings` | Yes | Create a new reading |
| `GET` | `/readings` | Yes | List user readings (optional `?date=YYYY-MM-DD`) |
| `GET` | `/readings/:id` | Yes | Get one reading owned by user |
| `PUT` | `/readings/:id` | Yes | Update reading and revalidate constraints |
| `DELETE` | `/readings/:id` | Yes | Delete reading owned by user |

### Reports

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/reports?date=YYYY-MM-DD` | Yes | Get daily, month-to-date, and previous-month stats |

## 17. Demo Credentials

After running `npm run seed`:

- **Patient Email**: `demo@sweety.com` / **Password**: `Sweety@123`
- **Doctor Email**: `doctor@sweety.com` / **Password**: `Sweety@123` (assigned to `demo@sweety.com`)
- **Sample data dates**: `2026-10-15`, `2026-10-14`, `2026-10-10`, `2026-09-30`, `2026-09-25` (select `2026-10-15` in Dashboard/Reports/Doctor Portal to preview all three reports immediately).

## 18. Assumptions and Limitations

### Notes

#### Assumptions

- Each user can record a maximum of four glucose readings per calendar day.
- Each of the four supported time slots can have only one reading per user per date.
- All reading dates are stored as PostgreSQL `DATE` values without time components.
- The application uses `Asia/Kolkata` as its default timezone.
- Monthly reports are calculated using calendar-month boundaries.
- Previous-month reports include the entire previous calendar month.
- Average readings are rounded to one decimal place.
- The application is intended for personal record keeping and does not provide medical advice.

## 19. Future Improvements

- Add pagination and date-range filtering to the reading history table.
- Add monthly glucose trend charts on the Reports page.
- Introduce automated frontend component tests with Vitest and React Testing Library.
- Add downloadable PDF/CSV reports.
- Add configurable user timezone preferences.
- Add Docker Compose for one-command local PostgreSQL setup.

