# Library Management System

Full-stack library management system built with **Node.js, Express, TypeScript, Prisma, PostgreSQL 16, React, Vite, pnpm, JWT, and Zod**.

The database implements a **14-table normalized schema (3NF/4NF)** including many-to-many `BookCategory` and `BookAuthor` junction tables, soft delete (`isDeleted`), database views, triggers, partial unique indexes, audit logging, automated email/expiration cron jobs, bulk CSV/Excel book import, and Swagger OpenAPI documentation.

---

## Tech Stack

- **Backend:** Node.js 22 LTS, Express 5, TypeScript, Prisma 6, PostgreSQL 16, Zod, JWT, bcryptjs, Multer, Nodemailer, node-cron, csv-parse, ExcelJS, Swagger UI
- **Frontend:** React 19, Vite, TypeScript, React Router, Axios
- **Package Manager & Infra:** `pnpm@9.15.0`, Docker Compose

---

## Prerequisites

- **Node.js** `>= 20.19` (recommended: Node.js 22 LTS)
- **pnpm** `9.15.0` — install globally if not available:
  ```bash
  npm install -g pnpm@9.15.0
  ```
- **PostgreSQL 16+** via **Docker Desktop** (recommended) or a local PostgreSQL installation

---

## Run Locally (Step by Step)

### 1. Start PostgreSQL

**Option A — Using Docker Compose (Recommended):**
From the repository root (`Library_Management/`):
```bash
docker compose up -d
```
This starts container `library_postgres` on port `5432` with database `library_db`, user `postgres`, and password `postgres`.

> **Windows note:** If you already have PostgreSQL installed directly on Windows, stop the local Windows PostgreSQL service (`Win + R` -> `services.msc` -> stop `postgresql-x64-*`) so it does not conflict with Docker on port `5432`.

**Option B — Using Local PostgreSQL (pgAdmin / psql):**
Create an empty database named `library_db` and use your local PostgreSQL credentials in `backend/.env` in Step 2.

---

### 2. Configure Environment Variables

Copy the example `.env` files for both `backend` and `frontend`:

```bash
# macOS / Linux / Git Bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
```powershell
# Windows PowerShell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Edit `backend/.env` as needed:
- **Database (`DB_*`, `DATABASE_URL`):** Keep defaults if using Docker Compose (`postgresql://postgres:postgres@localhost:5432/library_db`), or update with your local PostgreSQL user/password/port/database name.
- **JWT Secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`):** Replace placeholder values with two distinct random strings (required for production). You can generate them with:
  ```bash
  node -e "console.log('JWT_ACCESS_SECRET=' + require('crypto').randomBytes(32).toString('hex')); console.log('JWT_REFRESH_SECRET=' + require('crypto').randomBytes(32).toString('hex'));"
  ```
- **SMTP Email (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`):** Optional for local development. When left empty, reminder emails are safely logged to the terminal instead of failing.

Verify `frontend/.env`:
```env
VITE_API_URL=http://localhost:3000/api/v1
```

---

### 3. Install Dependencies

Install dependencies inside **both** `backend` and `frontend`:

```bash
cd backend
pnpm install

cd ../frontend
pnpm install
```

*(Note: Running `pnpm` from the repository root will fail because `package.json` lives inside `backend/` and `frontend/`.)*

---

### 4. Setup Database (Prisma Generate, Migrate & Seed)

From `backend/`:

```bash
cd backend
pnpm prisma:generate
pnpm db:migrate
pnpm db:seed
```

- `pnpm prisma:generate` — Generates the Prisma Client from `prisma/schema.prisma`.
- `pnpm db:migrate` — Runs `prisma migrate deploy` to apply all committed SQL migrations (14 tables, views `v_book_availability` & `v_overdue_details`, triggers, and partial unique indexes).
- `pnpm db:seed` — Populates 9 library settings, 22 users across all 4 roles, 8 categories, 15 authors, 35 books, 119 physical copies, 105+ borrow history records, fines, reservations, and audit logs.

> **Important:** Use `pnpm db:migrate` (`prisma migrate deploy`) when pulling changes from Git. Only run `prisma migrate dev --name <migration_name>` when intentionally modifying `prisma/schema.prisma` to create a new migration.

---

### 5. Run Backend & Frontend

Open **two separate terminals**:

**Terminal 1 — Backend API (`http://localhost:3000`):**
```bash
cd backend
pnpm dev
```

**Terminal 2 — Frontend Web App (`http://localhost:5173`):**
```bash
cd frontend
pnpm dev
```

---

## Service URLs

| Service | URL |
|---|---|
| Frontend Web App | `http://localhost:5173` |
| Backend API Base | `http://localhost:3000/api/v1` |
| Health Check | `http://localhost:3000/health` |
| Swagger API Docs | `http://localhost:3000/api-docs` |
| OpenAPI JSON Spec | `http://localhost:3000/api-docs.json` |

---

## Seeded Test Accounts

All seeded accounts share the default password: **`password123`**

| Role | Email | Status |
|---|---|---|
| `MANAGER` | `manager@example.com` | `ACTIVE` |
| `LIBRARIAN` | `librarian@example.com`, `librarian2@example.com` | `ACTIVE` |
| `LECTURER` | `lecturer1@example.com` .. `lecturer4@example.com` | `ACTIVE` |
| `STUDENT` | `student1@example.com` .. `student14@example.com` | `ACTIVE` |
| `STUDENT` | `student15@example.com` | `LOCKED` (for testing locked-account login rejection) |

---

## Useful Commands

| Task | Command (run inside `backend/` unless noted) |
|---|---|
| Open Prisma Studio (GUI for 14 tables) | `pnpm exec prisma studio` |
| Build Backend TypeScript | `pnpm build` |
| Start Production Backend | `pnpm start` |
| Reset & Re-seed Local DB | `pnpm db:reset && pnpm db:seed` |
| Build Frontend | `cd frontend && pnpm build` |
| Run `EXPLAIN ANALYZE` Index Check | `docker exec -i library_postgres psql -U postgres -d library_db < database/explain-analyze.sql` |
| Backup PostgreSQL (PowerShell) | `.\database\backup\backup.ps1` |
| Backup PostgreSQL (Bash) | `./database/backup/backup.sh` |

---

## Documentation & API Testing

- **Database Schema & Normalization (14 Tables):** [docs/DB-Schema.md](docs/DB-Schema.md)
- **API Reference (`/api/v1`):** [docs/API.md](docs/API.md)
- **Postman Collection:** [docs/Library_Management_Sy.postman_collection.json](docs/Library_Management_Sy.postman_collection.json)

---

## Troubleshooting

- **`Error: P1000: Authentication failed against database server`**: Usually means a local Windows PostgreSQL service is already listening on port `5432` with a different password than Docker. Either stop the local Windows PostgreSQL service (`services.msc`) or update `backend/.env` with your local PostgreSQL password.
- **`pnpm: The term 'pnpm' is not recognized`**: Install pnpm globally via `npm install -g pnpm@9.15.0` and reopen your terminal, or run scripts with `npm run <script>` (and `npm install --no-package-lock` to avoid generating `package-lock.json`).
- **`ERR_PNPM_NO_PKG_MANIFEST`**: Make sure you `cd backend` or `cd frontend` before running `pnpm` commands.
