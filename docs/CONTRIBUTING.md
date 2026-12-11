# Contributing Guide & Coding Standards

## 1. Branching Strategy

- **`main`**: Production-ready branch; always deployable. Merge only reviewed code from `develop`.
- **`develop`**: Active integration branch for ongoing team work.
- **Feature branches**: `feature/<owner>-<short-description>` (e.g., `feature/sy-crud-apis`, `feature/kiet-borrow`)
- **Bugfix branches**: `fix/<owner>-<short-description>` or `bugfix/<short-description>`
- **Documentation branches**: `docs/<owner>-<short-description>`

Always branch from the latest `develop` and open a Pull Request for peer review before merging.

```bash
git checkout develop
git pull origin develop
git checkout -b feature/<your-name>-<feature>
```

---

## 2. Commit Message Convention

Follow **Conventional Commits** (`type(scope): concise imperative description`):

| Type | Usage |
|---|---|
| `feat` | New feature or endpoint |
| `fix` | Bug fix |
| `refactor` | Code restructuring without behavior change |
| `docs` | Documentation, README, Swagger, ERD |
| `chore` | Tooling, dependencies, configs, merge conflict resolution |
| `style` | Formatting, CSS, whitespace |

Keep commits atomic (one logical change per commit). Example:
- `feat(users): add role update endpoint and librarian lookup access`
- `fix(imports): reject legacy xls files and handle multer size limits`

---

## 3. Coding Standards

### TypeScript & Formatting
- Use **2-space indentation**, explicit types for API contracts and DTOs, and meaningful `camelCase` / `PascalCase` identifiers.
- Avoid `any` unless unavoidable (and justify with an inline comment).
- Remove unused imports, commented-out code blocks, and temporary `TODO` comments before opening a PR.
- Run formatting and checks locally before pushing:

```bash
# Backend
cd backend
pnpm lint
pnpm build

# Frontend
cd frontend
pnpm lint
pnpm build
```

### Architecture & Security Rules
- **Layered Backend Architecture:** Keep `route.ts` (HTTP routing + middleware), `*.validation.ts` (Zod schemas), `*.controller.ts` (request/response handling), and `*.service.ts` (business rules + Prisma transactions) cleanly separated.
- **Never trust client input:** Validate all request bodies and query parameters with Zod on the server.
- **Database changes:** Never edit previously deployed SQL migrations; add a new timestamped Prisma migration instead (`backend/prisma/migrations/`), and keep `database/schema.sql` and `docs/DB-Schema.md` synchronized.
- **Secrets:** Never commit `.env` files, credentials, API keys, uploaded files (`backend/uploads/`), or SQL dump files (`database/backup/*.sql`). Update `.env.example` whenever a new environment variable is introduced.

---

## 4. Pull Request Checklist

- [ ] Rebased or merged with latest `develop` with zero conflicts.
- [ ] `pnpm build` and `pnpm lint` pass in affected workspaces (`backend` / `frontend`).
- [ ] New/changed endpoints documented in `docs/API.md` and Swagger.
- [ ] Tested affected flows manually with relevant user roles (`STUDENT`, `LECTURER`, `LIBRARIAN`, `MANAGER`).
