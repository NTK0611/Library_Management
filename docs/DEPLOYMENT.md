# Deployment Guide

This guide covers deploying the **Library Management System** (PostgreSQL 16 + Express/TypeScript Backend + React/Vite Frontend) to production.

---

## Architecture Overview

- **Database:** Managed PostgreSQL 16 (Railway Postgres, Render Postgres, Neon, or Supabase)
- **Backend API:** Node.js 22 web service (Railway or Render) serving `/api/v1/*`, `/health`, `/api-docs`, and `/uploads/*`
- **Frontend SPA:** Static React/Vite build (Vercel or Netlify) communicating with the backend via `VITE_API_URL`

---

## 1. Deploy PostgreSQL & Backend (Railway / Render)

### Service Settings
- **Root Directory:** `backend`
- **Install Command:** `pnpm install --frozen-lockfile`
- **Build Command:** `pnpm build` *(runs `prisma generate && tsc`)*
- **Pre-Deploy / Release Command:** `pnpm db:migrate` *(runs `prisma migrate deploy`)*
- **Start Command:** `pnpm start` *(runs `node dist/server.js`)*
- **Health Check Path:** `/health`

### Required Backend Environment Variables

```env
NODE_ENV=production
PORT=3000
CLIENT_URL=https://<your-frontend-domain>
DATABASE_URL=postgresql://<user>:<password>@<host>:<port>/<db>?sslmode=require
JWT_ACCESS_SECRET=<64-char-random-hex>
JWT_REFRESH_SECRET=<different-64-char-random-hex>
JWT_ACCESS_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d
ENABLE_CRON_JOBS=true
```

Optional SMTP variables (for real email reminders; safe dev/log fallback if omitted):
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<your-smtp-user>
SMTP_PASS=<your-app-password>
MAIL_FROM="Library Management <noreply@yourdomain.com>"
```

Generate strong JWT secrets locally with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Seed Production Demo Data (Run Once)
After migrations succeed, populate initial settings, test accounts, and catalog data:
```bash
pnpm db:seed
```

> **Uploads storage note:** Book covers are stored under `backend/uploads/covers/`. On ephemeral container platforms (e.g., Railway/Render), mount a persistent volume at `/app/uploads` (or `backend/uploads`) so uploaded cover images survive redeploys.

---

## 2. Deploy Frontend (Vercel / Netlify)

### Project Settings
- **Root Directory:** `frontend`
- **Install Command:** `pnpm install --frozen-lockfile`
- **Build Command:** `pnpm build` *(runs `tsc -b && vite build`)*
- **Output Directory:** `dist`

### Required Frontend Environment Variables

```env
VITE_API_URL=https://<your-backend-domain>/api/v1
```

### SPA Routing Rewrite
Ensure all client-side routes fallback to `index.html`:
- **Vercel (`vercel.json` in `frontend/` if needed):** rewrite `/(.*)` → `/index.html`
- **Netlify (`_redirects` in `frontend/public/`):** `/* /index.html 200`

---

## 3. Post-Deployment Verification Checklist

1. `GET https://<backend>/health` returns `{"status":"ok"}`.
2. `GET https://<backend>/api-docs` loads Swagger UI over HTTPS.
3. Log in on `https://<frontend>/login` with seeded accounts (`manager@example.com`, `librarian@example.com`, `lecturer1@example.com`, `student1@example.com` / `password123`).
4. Verify book catalog search, filters, pagination, cover images, borrow/return flow, reservations, fines, CSV/XLSX import, and reports with zero 500 errors and zero browser console errors.
5. Verify responsive layout on desktop (`1920x1080`), tablet (`768x1024`), and mobile (`375x667`).

---

## 4. Database Backup & Restore

- **Windows PowerShell:** `.\database\backup\backup.ps1`
- **macOS / Linux / Git Bash:** `./database/backup/backup.sh`
- **Restore:**
  ```bash
  docker exec -i library_postgres psql -U postgres -d library_db < database/backup/library_db_<timestamp>.sql
  ```
