# API Documentation – Data & Integration Services (V6)

- **Owner:** Sy
- **Base URL:** `http://localhost:3000/api/v1`
- **Swagger UI:** `http://localhost:3000/api-docs`
- **Authentication:** `Authorization: Bearer <accessToken>` header

---

## 1. Shared Internal Service Contracts (Sy – Kiet)

The following shared utilities and service methods are exported with stable signatures for core business modules (`BookService`, `BorrowService`, `FineService`, `ReservationService`):

```ts
// Prisma Client singleton (both import paths are supported)
import prisma from '../config/prisma';
// or: import { prisma } from '../../database/prisma.client';

// SettingService (src/modules/settings/setting.service.ts)
SettingService.getNumber(key: string, tx?: DbClient): Promise<number>
SettingService.getForRole(
  role: Role | string,
  name: 'MAX_BOOKS' | 'LOAN_DAYS' | 'MAX_RENEWALS',
  tx?: DbClient,
): Promise<number>

// AuditService (src/modules/audit-logs/audit.service.ts)
AuditService.log(userId, action, entityType, entityId?, tx?, extra?): Promise<AuditLog>

// NotificationService (src/modules/notifications/notification.service.ts)
NotificationService.sendReservationReady({
  userId,
  email,
  fullName,
  reservationId,
  bookTitle,
  barcode,
  expiresAt,
})
```

---

## 2. Endpoints Owned by Sy

### 2.1. Users (`/api/v1/users`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/users` | `MANAGER` | List users with filters (`role`, `status`, `keyword`, `page`, `limit`) |
| `GET` | `/users/:id` | `MANAGER` | Get user details by ID |
| `POST` | `/users` | `MANAGER` | Create a new user account with any role |
| `GET` | `/users/me` | Authenticated | View current user profile |
| `PUT` | `/users/me` | Authenticated | Update own profile & optionally change password (`currentPassword`, `newPassword`) |
| `PATCH` | `/users/:id/status` | `MANAGER` | Lock or unlock a user account (`{ "status": "ACTIVE" \| "LOCKED" }`) |

### 2.2. Categories (`/api/v1/categories`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/categories` | Authenticated | List categories with active `bookCount` and optional `keyword` filter |
| `GET` | `/categories/:id` | Authenticated | Get category details |
| `POST` | `/categories` | `MANAGER` | Create a category (auto-generates URL-safe `slug` when omitted) |
| `PUT` | `/categories/:id` | `MANAGER` | Update a category |
| `DELETE` | `/categories/:id` | `MANAGER` | Delete a category (returns `409 CONFLICT` if still linked in `book_categories`) |

### 2.3. Authors (`/api/v1/authors`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/authors` | Authenticated | List authors with pagination and `keyword` search |
| `GET` | `/authors/:id` | Authenticated | Get author details |
| `POST` | `/authors` | `MANAGER` | Create an author |
| `PUT` | `/authors/:id` | `MANAGER` | Update an author |
| `DELETE` | `/authors/:id` | `MANAGER` | Delete an author (returns `409 CONFLICT` if still linked in `book_authors`) |

### 2.4. Book Copies (`/api/v1/copies`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/copies` | `LIBRARIAN`, `MANAGER` | List physical copies (filters: `bookId`, `availabilityStatus`, `conditionStatus`, `keyword`, `includeDeleted`) |
| `GET` | `/copies/barcode/:code` | `LIBRARIAN`, `MANAGER` | Fast barcode lookup returning book info, categories, authors, active borrow, and ready reservation |
| `GET` | `/copies/:id` | `LIBRARIAN`, `MANAGER` | Get copy details by ID |
| `POST` | `/copies` | `LIBRARIAN`, `MANAGER` | Create a new physical copy |
| `PATCH` | `/copies/:id` | `LIBRARIAN`, `MANAGER` | Update availability status, condition status, shelf location, or notes |
| `DELETE` | `/copies/:id` | `LIBRARIAN`, `MANAGER` | **Soft Delete** when borrow/reservation history exists; returns `409` if `BORROWED` or `RESERVED` |

### 2.5. Library Settings (`/api/v1/settings`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/settings` | `MANAGER` | List all dynamic library policy settings |
| `GET` | `/settings/:key` | `MANAGER` | Get a specific setting by key |
| `PUT` | `/settings/:key` | `MANAGER` | Update setting value with type validation & audit logging |

### 2.6. Audit Logs (`/api/v1/audit-logs`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/audit-logs` | `MANAGER` | Query system audit trail (filters: `userId`, `action`, `entityType`, `from`, `to`, pagination) |

### 2.7. Reports (`/api/v1/reports`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/reports/summary` | `MANAGER` | Overview metrics for books, copies, users, borrows, overdue items, fines, and reservations |
| `GET` | `/reports/top-books` | `MANAGER` | Most borrowed books ranked by loan count (query: `limit`, `from`, `to`) |

### 2.8. Bulk Imports (`/api/v1/imports`)
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/imports/template?format=xlsx\|csv` | `MANAGER` | Download CSV or Excel import template |
| `POST` | `/imports/books?dryRun=true\|false` | `MANAGER` | Upload `multipart/form-data` (`file`). Supports `;`-delimited `categories` and `authors`, plus validation preview via `?dryRun=true`. |
