# Library Management System – REST API Reference (`/api/v1`)

- **Base URL:** `http://localhost:3000/api/v1`
- **Health Check:** `GET http://localhost:3000/health`
- **Swagger UI:** `http://localhost:3000/api-docs`
- **OpenAPI JSON:** `http://localhost:3000/api-docs.json`
- **Postman Collection:** [Library_Management_Sy.postman_collection.json](./Library_Management_Sy.postman_collection.json)
- **Authentication:** `Authorization: Bearer <accessToken>`

---

## 1. Response & Error Formats

- **Core Circulation/Catalog Endpoints** (`/auth`, `/books`, `/borrow-records`, `/reservations`, `/fines`):
  - Single resource: raw JSON object
  - Paginated list: `{ items: T[], total: number, page: number, limit: number }`
- **Admin, Reference & Analytics Endpoints** (`/users`, `/categories`, `/authors`, `/copies`, `/settings`, `/audit-logs`, `/reports`, `/imports`):
  - Single resource: `{ success: true, data: T }`
  - Paginated list: `{ success: true, items: T[], pagination: { total, page, limit, totalPages } }`
- **Errors (`4xx` / `5xx`)**:
  - `{ message: string, errorCode: string }` (e.g., `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `INTERNAL_ERROR`)

---

## 2. Authentication (`/api/v1/auth`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Self-register (`email`, `password` min 8, `fullName`, optional `phone`/`role`). Returns `{ user, accessToken, refreshToken }`. |
| `POST` | `/auth/login` | Public | Authenticate active account. Returns `{ user, accessToken, refreshToken }`. |
| `POST` | `/auth/refresh` | Public | Exchange `{ refreshToken }` for a fresh `{ accessToken, refreshToken }` pair. |

---

## 3. Users (`/api/v1/users`)

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/users/me` | Authenticated | View current user profile |
| `PUT` | `/users/me` | Authenticated | Update own profile & optionally change password (`currentPassword`, `newPassword`) |
| `GET` | `/users` | `LIBRARIAN`, `MANAGER` | List users with validated filters (`role`, `status`, `keyword`, `includeDeleted`, `page`, `limit`) |
| `GET` | `/users/borrowers/search` | `LIBRARIAN`, `MANAGER` | Quick search active `STUDENT`/`LECTURER` borrowers by name, email, or student/staff code (`?keyword=`) |
| `GET` | `/users/:id` | `LIBRARIAN`, `MANAGER` | Get user details by ID |
| `POST` | `/users` | `MANAGER` | Create a new user account with any role |
| `PATCH` | `/users/:id/status` | `MANAGER` | Lock or unlock a user account (`{ "status": "ACTIVE" \| "LOCKED" }`) |
| `PATCH` | `/users/:id/role` | `MANAGER` | Change a user's role (`{ "role": "STUDENT" \| "LECTURER" \| "LIBRARIAN" \| "MANAGER" }`; blocks self-demotion) |
| `DELETE` | `/users/:id` | `MANAGER` | Soft delete user (returns `409 CONFLICT` if user has active borrows, unpaid fines, or active reservations) |

---

## 4. Books (`/api/v1/books`)

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/books` | Public | Search & filter catalog (`keyword`, `categoryId`, `authorId`, `publishYear`, `language`, `availableOnly`, `sortBy`, `sortOrder`, `page`, `limit`) |
| `GET` | `/books/:id` | Public | Get book details with categories, authors, copies, `totalCopies`, and `availableCopies` |
| `POST` | `/books` | `MANAGER` | Create a book with N–N `categoryIds` and `authorIds` |
| `PUT` | `/books/:id` | `MANAGER` | Update book metadata, categories, and authors |
| `DELETE` | `/books/:id` | `MANAGER` | Soft delete book (returns `409` if copies are actively borrowed) |
| `POST` | `/books/:id/cover` | `MANAGER` | Upload book cover image (`multipart/form-data`, field `cover`, `.jpg`/`.jpeg`/`.png`/`.webp`, max 2 MB). Served at `/uploads/covers/<file>`. |

---

## 5. Categories (`/api/v1/categories`)

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/categories` | Public | List active categories with `bookCount` and optional `keyword` filter |
| `GET` | `/categories/:id` | Public | Get category details |
| `POST` | `/categories` | `MANAGER` | Create a category (auto-generates URL-safe `slug` when omitted; rejects empty slugs) |
| `PUT` | `/categories/:id` | `MANAGER` | Update a category |
| `DELETE` | `/categories/:id` | `MANAGER` | Soft delete a category (returns `409 CONFLICT` if still linked to active books) |

---

## 6. Authors (`/api/v1/authors`)

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/authors` | Public | List active authors with pagination (`page`, `limit`) and `keyword` search |
| `GET` | `/authors/:id` | Public | Get author details |
| `POST` | `/authors` | `MANAGER` | Create an author (`name`, `bio`, `nationality`, `birthYear`) |
| `PUT` | `/authors/:id` | `MANAGER` | Update an author |
| `DELETE` | `/authors/:id` | `MANAGER` | Soft delete an author (returns `409 CONFLICT` if still linked to active books) |

---

## 7. Physical Book Copies (`/api/v1/copies`)

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/copies` | `LIBRARIAN`, `MANAGER` | List physical copies with validated filters (`bookId`, `availabilityStatus`, `conditionStatus`, `keyword`, `includeDeleted`, `page`, `limit`) |
| `GET` | `/copies/barcode/:code` | `LIBRARIAN`, `MANAGER` | Fast barcode lookup returning book info, categories, authors, `activeBorrow`, and `readyReservation` |
| `GET` | `/copies/:id` | `LIBRARIAN`, `MANAGER` | Get copy details by ID |
| `POST` | `/copies` | `LIBRARIAN`, `MANAGER` | Create a new physical copy |
| `PATCH` | `/copies/:id` | `LIBRARIAN`, `MANAGER` | Update shelf location, condition, or allowed availability status (blocks manual overrides on `BORROWED`/`RESERVED` copies) |
| `DELETE` | `/copies/:id` | `LIBRARIAN`, `MANAGER` | Soft delete when borrow/reservation history exists (hard delete otherwise); returns `409` if `BORROWED` or `RESERVED` |

---

## 8. Borrow Records (`/api/v1/borrow-records`)

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/borrow-records` | `LIBRARIAN`, `MANAGER` | List borrow records (filters: `borrowerId`, `librarianId`, `status`, `page`, `limit`) |
| `GET` | `/borrow-records/me` | `STUDENT`, `LECTURER` | List current reader's borrow records (`status`, `page`, `limit`) |
| `GET` | `/borrow-records/overdue` | `LIBRARIAN`, `MANAGER` | List overdue unreturned borrow details with `daysOverdue` |
| `POST` | `/borrow-records` | `LIBRARIAN`, `MANAGER` | Create a borrow slip (`{ borrowerId, copyIds[] }`); enforces role max-books, unpaid fines, and `READY` reservation matching |
| `POST` | `/borrow-records/:id/return` | `LIBRARIAN`, `MANAGER` | Return one or more copies (`details: [{ copyId, conditionStatus, damageFineAmount?, lostFineAmount? }]`); auto-calculates late fines & advances reservation queue |
| `POST` | `/borrow-records/:id/renew` | Authenticated | Renew an eligible borrowed copy (`{ detailId }`); checks max renewals, overdue status, and pending reservations |

---

## 9. Reservations (`/api/v1/reservations`)

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/reservations` | `LIBRARIAN`, `MANAGER` | List reservations (`userId`, `bookId`, `status`, `page`, `limit`) with FIFO `queuePosition` for `PENDING` items |
| `GET` | `/reservations/me` | `STUDENT`, `LECTURER` | List current reader's reservations with `queuePosition` |
| `POST` | `/reservations` | `STUDENT`, `LECTURER` | Reserve a book when no `AVAILABLE` copies remain (`{ bookId }`) |
| `DELETE` | `/reservations/:id` | Authenticated | Cancel a `PENDING` or `READY` reservation (members can cancel only their own) |

---

## 10. Fines (`/api/v1/fines`)

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/fines` | `LIBRARIAN`, `MANAGER` | List fines (`userId`, `isPaid`, `reason`, `page`, `limit`) |
| `GET` | `/fines/me` | `STUDENT`, `LECTURER` | List current reader's fines (`page`, `limit`) |
| `PATCH` | `/fines/:id/pay` | `LIBRARIAN`, `MANAGER` | Mark a fine as paid, record `paidAt`, `collectedById`, and write `AuditLog` |

---

## 11. Settings, Audit Logs, Reports & Bulk Imports (Manager Only)

### Library Settings (`/api/v1/settings`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/settings` | `MANAGER` | List all dynamic library policy settings |
| `GET` | `/settings/:key` | `MANAGER` | Get a specific setting by key |
| `PUT` | `/settings/:key` | `MANAGER` | Update setting value with type/integer-bound validation & audit logging |

### Audit Logs (`/api/v1/audit-logs`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/audit-logs` | `MANAGER` | Query system audit trail with validated filters (`userId`, `action`, `entityType`, `from`, `to`, `page`, `limit`) |

### Reports (`/api/v1/reports`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/reports/summary` | `MANAGER` | Overview metrics for active/soft-deleted books & copies, active/locked users, borrows, overdue items, fines, and reservations |
| `GET` | `/reports/top-books` | `MANAGER` | Most borrowed books aggregated in SQL (validated query: `limit` 1..50, `from`, `to`) |

### Bulk Imports (`/api/v1/imports`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/imports/template?format=xlsx\|csv` | `MANAGER` | Download CSV or Excel (`.xlsx`) import template |
| `POST` | `/imports/books?dryRun=true\|false` | `MANAGER` | Upload `multipart/form-data` (`file`, `.csv` or `.xlsx`, max 5 MB). Supports `;`-delimited `categories` and `authors`, row-level validation preview (`?dryRun=true`), and atomic transactional import. |

---

## 12. Shared Internal Service Contracts

Exported utilities & service methods shared across backend modules:

```ts
import { prisma } from '../../database/prisma.client';
// SettingService.getNumber(key, tx?) / SettingService.getForRole(role, name, tx?)
// AuditService.log(userId, action, entityType, entityId?, tx?, extra?)
// NotificationService.sendReservationReady({ userId, email, fullName, reservationId, bookTitle, barcode, expiresAt })
// parseQuery(schema, req.query) from '../../utils/query.util'
```
