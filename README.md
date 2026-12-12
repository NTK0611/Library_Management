# Library Management System

Full-stack **Library Management System** (Course Final Project – Topic D) built with **Node.js 22, Express 5, TypeScript, Prisma 6, PostgreSQL 16, React 19, Vite 8, pnpm, JWT, and Zod**.

The database implements a **14-table normalized schema (3NF/4NF)** including many-to-many `BookCategory` and `BookAuthor` junction tables, soft delete (`isDeleted`), database views, triggers, `CHECK` constraints, partial unique indexes, audit logging, automated email/expiration cron jobs, barcode scanning, bulk CSV/Excel book import, reporting dashboard, and Swagger OpenAPI documentation.

---

## Team Members & Roles

| Member | GitHub | Primary Responsibilities |
|---|---|---|
| **Phan Tiến Sỹ** | `Sy` | Database design (14 tables, 3NF/4NF, migrations, views, triggers, `CHECK` constraints, seed, backup/tuning), Users, Categories, Authors, Copies, Settings, Audit Logs, Reports, Bulk CSV/Excel Import, Notifications & Cron Jobs, Documentation |
| **Kiệt** | `NTK0611` | Core Backend scaffolding, Authentication & JWT/RBAC middleware, Books & Cover Upload, Borrow/Return/Renew workflows, Reservation Queue, Fines, Swagger UI, Docker Compose |
| **Trần Đức Phát** | `meomeophat-afk` | Complete React + TypeScript Frontend (Responsive UI across 4 roles, Catalog search/filter/sort/pagination, Barcode USB & Camera scanner, Bulk Import UI, Reports Dashboard, Admin & Circulation screens) |

---

## Tech Stack

- **Backend:** Node.js `22 LTS`, Express `5.3`, TypeScript `5.9`, Prisma `6.19`, PostgreSQL `16`, Zod `4`, JWT (`jsonwebtoken`), `bcryptjs`, Multer `2`, Nodemailer `7`, `node-cron`, `csv-parse`, ExcelJS, Swagger UI, ESLint `9`
- **Frontend:** React `19.3`, TypeScript `6.0`, Vite `8.4`, React Router `7`, Axios `1.21`, ESLint `10`
- **Package Manager & Infra:** `pnpm@9.15.0`, Docker Compose

---

## Repository Structure

```text
Library_Management/
├── README.md                  # Full project overview & setup guide
├── LICENSE                    # MIT License
├── .gitignore                 # Ignore rules (env, build, uploads, SQL dumps)
├── docker-compose.yml         # PostgreSQL 16 container setup
├── database/
│   ├── schema.sql             # Consolidated 14-table PostgreSQL DDL
│   ├── seed-data.sql          # Base SQL seed data (full seed in backend/prisma/seed.ts)
│   ├── ER-diagram.png         # Conceptual ER diagram (14 entities)
│   ├── relational-schema.png  # Relational table schema diagram
│   ├── explain-analyze.sql    # Index tuning EXPLAIN ANALYZE queries
│   └── backup/                # PostgreSQL backup scripts (PowerShell & Bash)
├── backend/
│   ├── README.md              # Backend-specific setup & module layout
│   ├── package.json
│   ├── eslint.config.js       # ESLint v9 flat config
│   ├── prisma/                # Prisma schema, 5 SQL migrations, realistic seed.ts
│   └── src/                   # Layered REST API modules, middlewares, jobs, utils
├── frontend/
│   ├── README.md              # Frontend-specific setup & build commands
│   ├── package.json
│   └── src/                   # React pages, components, API clients, AuthContext
└── docs/
    ├── API.md                 # Complete /api/v1 endpoint reference
    ├── DB-Schema.md           # 14-table schema, 3NF/4NF, views, triggers & constraints
    ├── DEPLOYMENT.md          # Production deployment guide (Railway/Render + Vercel)
    ├── CONTRIBUTING.md        # Branching, commits & coding standards
    └── Library_Management_Sy.postman_collection.json
```

---

## Live Demo URL

- **Live Web App (Railway):** https://library-app-vn.up.railway.app/login
- **Hosting Platform:** Deployed on Railway (PostgreSQL + Backend API + Frontend Web App). See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for deployment configuration details.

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
Starts container `library_postgres` on port `5432` with database `library_db`, user `postgres`, password `postgres`.

> **Windows note:** If a local Windows PostgreSQL service is already running on port `5432`, stop it (`Win + R` -> `services.msc` -> stop `postgresql-x64-*`) or update `backend/.env` with your local credentials.

**Option B — Using Local PostgreSQL:**
Create an empty database named `library_db` and configure `DATABASE_URL` in `backend/.env`.

### 2. Configure Environment Variables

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

Key variables:
- `backend/.env`: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`, optional `SMTP_*` (emails safely log locally when SMTP is left blank).
- `frontend/.env`: `VITE_API_URL=http://localhost:3000/api/v1`

### 3. Install Dependencies

```bash
cd backend && pnpm install
cd ../frontend && pnpm install
```

### 4. Setup Database (Prisma Generate, Migrate & Seed)

```bash
cd backend
pnpm prisma:generate
pnpm db:migrate
pnpm db:seed
```

- `pnpm prisma:generate` — Generates Prisma Client from `prisma/schema.prisma`.
- `pnpm db:migrate` — Applies all 5 committed SQL migrations (14 tables, views `v_book_availability` & `v_overdue_details`, trigger, `CHECK` constraints, and partial unique indexes).
- `pnpm db:seed` — Populates 9 settings, 22 users across all 4 roles, 8 categories, 15 authors, 35 books, 119 physical copies, 105+ borrow records, fines, 12 reservations, 55 audit logs, and notification logs.

### 5. Run Backend & Frontend

Open two separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:3000)
cd backend && pnpm dev

# Terminal 2 — Frontend Web App (http://localhost:5173)
cd frontend && pnpm dev
```

---

## Service URLs

| Service | Local URL |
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
| `STUDENT` | `student15@example.com` | `LOCKED` (for testing locked-account rejection) |

---

## How to Run Tests, Checks & Build

```bash
# Backend checks (TypeScript compile + Prisma client + ESLint)
cd backend
pnpm build
pnpm lint

# Frontend checks (TypeScript compile + Vite production bundle + ESLint)
cd frontend
pnpm build
pnpm lint

# Database index EXPLAIN ANALYZE verification
docker exec -i library_postgres psql -U postgres -d library_db < database/explain-analyze.sql

# PostgreSQL backup scripts
.\database\backup\backup.ps1   # Windows PowerShell
./database/backup/backup.sh    # macOS / Linux / Git Bash
```

API smoke & workflow testing can also be run by importing [docs/Library_Management_Sy.postman_collection.json](docs/Library_Management_Sy.postman_collection.json) into Postman or using Swagger UI at `/api-docs`.

---

## Screenshots of Main Features

### 1. Authentication (Login)
![Login Page](docs/screenshots/01-login.jpg)

### 2. Reader – Book Catalog (Multi-Criteria Search, Filters & Sorting)
![Book Catalog](docs/screenshots/02-book-catalog.png)

### 3. Reader – My Reservations (FIFO Queue Tracking)
![My Reservations](docs/screenshots/03-my-reservations.png)

### 4. Librarian – Create Borrow Record (Borrower Search & USB/Camera Barcode Scanner)
![Create Borrow Record](docs/screenshots/04-create-borrow.png)

### 5. Librarian – Book Returns (Paginated Records & Condition Assessment)
![Book Returns](docs/screenshots/05-book-returns.png)

### 6. Manager – Book Management (CRUD, Cover Upload & Multi-Category/Author)
![Book Management](docs/screenshots/06-book-management.png)

### 7. Manager – User Management (Account Creation, Roles & Access Control)
![User Management](docs/screenshots/07-user-management.png)

### 8. Manager – Bulk Book Import (CSV/Excel Templates & Validation)
![Bulk Book Import](docs/screenshots/08-import-books.png)

### 9. Manager – Reports Dashboard (Real-Time Circulation & Fine Analytics)
![Reports Dashboard](docs/screenshots/09-reports-dashboard.png)

### 10. Manager – Audit Log (System-Wide Audit Trail)
![Audit Log](docs/screenshots/10-audit-log.png)

---

## Database Diagrams

- **Conceptual ER Diagram:** [database/ER-diagram.png](database/ER-diagram.png)
- **Relational Schema Diagram:** [database/relational-schema.png](database/relational-schema.png)

---

## Known Issues & Limitations

- **Local file storage for book covers:** Uploaded cover images are stored on the backend filesystem (`backend/uploads/covers/`). Production deployments on ephemeral containers require a persistent volume or object storage (S3/R2/Cloudinary).
- **Email delivery without SMTP:** When `SMTP_*` environment variables are not configured, reminder and reservation emails run in simulated mode and log to the backend console rather than sending real SMTP messages.
- **Camera barcode scanning browser support:** The camera scanner relies on the browser `BarcodeDetector` API (supported in Chromium-based browsers over HTTPS/`localhost`); unsupported browsers fall back to manual or USB barcode input.

---

## Documentation

- **Backend Guide:** [backend/README.md](backend/README.md)
- **Frontend Guide:** [frontend/README.md](frontend/README.md)
- **Database Schema & Normalization (14 Tables):** [docs/DB-Schema.md](docs/DB-Schema.md)
- **API Reference (`/api/v1`):** [docs/API.md](docs/API.md)
- **Deployment Guide:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- **Contributing & Coding Standards:** [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md)
- **License:** [LICENSE](LICENSE)
