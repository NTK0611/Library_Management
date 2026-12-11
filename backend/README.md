# Library Management Backend

RESTful API server built with **Node.js 22, Express 5, TypeScript, Prisma 6, PostgreSQL 16, Zod, JWT, Multer, Nodemailer, node-cron, csv-parse, ExcelJS, and Swagger UI**.

## Prerequisites

- **Node.js** `>= 20.19` (recommended: Node.js 22 LTS)
- **pnpm** `9.15.0`
- **PostgreSQL 16+** (via root `docker compose up -d` or local PostgreSQL)

## Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | Runtime environment (`development` / `production`) |
| `PORT` | No | `3000` | HTTP server port |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed frontend origin |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection URI |
| `JWT_ACCESS_SECRET` | **Yes** | — | Secret key for signing access tokens |
| `JWT_REFRESH_SECRET` | **Yes** | — | Secret key for signing refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | No | `1d` | Access token TTL |
| `JWT_REFRESH_EXPIRES_IN` | No | `7d` | Refresh token TTL |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | No | simulated | Optional SMTP config; logs emails locally when omitted |
| `ENABLE_CRON_JOBS` | No | `true` | Enable daily email reminders (`08:00 VN`) and hourly reservation expiration |

## Setup & Commands

```bash
pnpm install          # Install dependencies
pnpm prisma:generate  # Generate Prisma Client
pnpm db:migrate       # Apply committed SQL migrations (prisma migrate deploy)
pnpm db:seed          # Seed 14 tables with realistic sample data (100+ records)
pnpm dev              # Start development server with hot reload (port 3000)
```

### Build, Lint & Format Checks

```bash
pnpm build            # prisma generate && tsc
pnpm lint             # eslint src prisma
pnpm format           # prettier --write "src/**/*.ts" "prisma/**/*.ts"
pnpm start            # Run compiled production server (node dist/server.js)
```

## Module Layout (`src/`)

- `config/` — environment config, Prisma client, JWT helpers, Nodemailer, Swagger
- `middlewares/` — JWT auth, RBAC role guard, Zod validation, rate limiter, file upload, error handler
- `modules/` — `auth`, `users`, `categories`, `authors`, `books`, `copies`, `borrow-records`, `reservations`, `fines`, `settings`, `audit-logs`, `reports`, `imports`, `notifications`
- `jobs/` — scheduled reminder emails & reservation expiration tasks
- `utils/` — Vietnam timezone date helpers (`date.util.ts`) & shared Zod query validation (`query.util.ts`)

## API Docs

- Swagger UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/api-docs.json`
- Health Check: `http://localhost:3000/health`
- Full API Reference: [../docs/API.md](../docs/API.md)
