# Database Schema Documentation (14 Tables - V6)

**Owner:** Sy (Database + Data & Integration Backend Services)  
**DBMS:** PostgreSQL 16 (Docker Compose) + Prisma ORM (`backend/prisma/schema.prisma`)  
**Scale:** 14 tables (12 core entities + 2 pure junction tables `book_categories` and `book_authors`), 120+ columns, normalized to **3NF / BCNF / 4NF**.

---

## 1. 14-Table ER Diagram (Mermaid)

```mermaid
erDiagram
  users ||--o{ borrow_records : "borrows (borrower_id)"
  users ||--o{ borrow_records : "issues (librarian_id)"
  users ||--o{ reservations : "places"
  users ||--o{ fines : "owes"
  users ||--o{ fines : "collects"
  users ||--o{ audit_logs : "performs"
  users ||--o{ notification_logs : "receives"
  users ||--o{ library_settings : "updates"

  books ||--o{ book_categories : "classified_in"
  categories ||--o{ book_categories : "contains"
  books ||--o{ book_authors : "written_by"
  authors ||--o{ book_authors : "authored"
  books ||--o{ book_copies : "has_physical"
  books ||--o{ reservations : "reserved_for"

  book_copies ||--o{ borrow_details : "loaned_in"
  book_copies ||--o{ reservations : "assigned_to"
  borrow_records ||--o{ borrow_details : "contains"
  borrow_details ||--o{ fines : "incurs"
```

---

## 2. Table Overview & Constraints

| # | Prisma Model | SQL Table | Primary Key | Notes & Key Constraints |
|---|---|---|---|---|
| 1 | `User` | `users` | `user_id` (UUID) | Partial unique (`WHERE is_deleted = false`) on `email` and `student_or_staff_code`. `Role` enum (4 roles), `UserStatus` (`ACTIVE`/`LOCKED`). Soft delete (`is_deleted`, `deleted_at`, `deleted_by_id`) & trigger synchronizing `is_active`. |
| 2 | `Category` | `categories` | `category_id` (UUID) | Partial unique (`WHERE is_deleted = false`) on `name` and `slug`. Many-to-many with `books` via `book_categories`. Supports soft delete. |
| 3 | `BookCategory` | `book_categories` | `(book_id, category_id)` | Pure N–N junction table. `ON DELETE CASCADE` (Book), `ON DELETE RESTRICT` (Category). |
| 4 | `Author` | `authors` | `author_id` (UUID) | Stores author metadata (`name`, `bio`, `nationality`, `birth_year`). Supports soft delete. |
| 5 | `BookAuthor` | `book_authors` | `(book_id, author_id)` | Pure N–N junction table. `ON DELETE CASCADE` (Book), `ON DELETE RESTRICT` (Author). |
| 6 | `Book` | `books` | `book_id` (UUID) | Partial unique (`WHERE is_deleted = false`) on `isbn`. Supports **Soft Delete** (`is_deleted`, `deleted_at`, `deleted_by_id`). Indexes: `isbn`, `title`, `publish_year`, `language`, `is_deleted`. |
| 7 | `BookCopy` | `book_copies` | `copy_id` (UUID) | Partial unique (`WHERE is_deleted = false`) on `barcode`. Supports **Soft Delete**. `AvailabilityStatus` and `ConditionStatus` enums. |
| 8 | `BorrowRecord` | `borrow_records` | `borrow_record_id` (UUID) | Borrow transaction header. Trigger enforces that `librarian_id` belongs to an `ACTIVE` `LIBRARIAN` or `MANAGER`. |
| 9 | `BorrowDetail` | `borrow_details` | `borrow_detail_id` (UUID) | Per-copy loan line item. Partial unique index guarantees a physical copy cannot be actively borrowed twice concurrently. |
| 10 | `Fine` | `fines` | `fine_id` (UUID) | Monetary penalty (`Decimal(10,2)`), reason (`OVERDUE`/`DAMAGED`/`LOST`), payment status, and collector reference. |
| 11 | `Reservation` | `reservations` | `reservation_id` (UUID) | FIFO reservation queue. Composite index `(book_id, status, created_at)`. |
| 12 | `LibrarySetting` | `library_settings` | `key` (VARCHAR) | Stores 9 dynamic library policy parameters (`STUDENT_MAX_BOOKS`, `FINE_PER_DAY`, etc.). |
| 13 | `AuditLog` | `audit_logs` | `audit_log_id` (UUID) | System-wide audit trail recording actor, action, target entity, JSONB `details`, and `ip_address`. |
| 14 | `NotificationLog` | `notification_logs` | `notification_log_id` (UUID) | Email reminder delivery log. Unique `(type, ref_id, period_key)` prevents duplicate sends. |

---

## 3. Normalization Analysis (3NF / 4NF)

- **1NF:** All columns store atomic values; multi-valued relationships such as multiple categories and authors per book are decomposed into `book_categories` and `book_authors`.
- **2NF:** Composite-key junction tables (`book_categories`, `book_authors`) contain only attributes fully dependent on the entire composite primary key.
- **3NF:** No transitive dependencies: bibliographic book metadata (`books`) is separated from physical copy inventory (`book_copies`); borrow headers (`borrow_records`) are separated from per-copy loan items (`borrow_details`); policy rules are centralized in `library_settings` rather than duplicated per user.
- **4NF:** Two independent multi-valued relationships `(Book <-> Category)` and `(Book <-> Author)` are separated into distinct junction tables (`book_categories`, `book_authors`), eliminating multi-valued dependencies (MVDs).

---

## 4. Database Views, Triggers & Partial Unique Indexes

Defined in `backend/prisma/migrations/20261127000002_views_triggers_indexes/migration.sql`:

1. **View `v_book_availability`**: Aggregates `total_copies`, `available_copies`, `borrowed_copies`, `reserved_copies`, and `damaged_or_lost_copies` for every non-deleted book (`is_deleted = false`).
2. **View `v_overdue_details`**: Lists all unreturned overdue copies with computed `overdue_days` and `estimated_fine` dynamically read from `FINE_PER_DAY` in `library_settings`.
3. **Trigger `trg_check_borrow_librarian_role`**: Prevents inserting or updating `borrow_records` if `librarian_id` does not reference an `ACTIVE` user with role `LIBRARIAN` or `MANAGER`.
4. **Trigger `trg_sync_user_is_active`**: Keeps `status` (`ACTIVE`/`LOCKED`) and `is_active` (`true`/`false`) automatically synchronized on the `users` table.
5. **Partial Unique Indexes**:
   - `ux_active_borrow_per_copy`: `(copy_id) WHERE return_date IS NULL`
   - `ux_active_reservation_user_book`: `(user_id, book_id) WHERE status IN ('PENDING', 'READY')`
   - `ux_active_reservation_copy`: `(copy_id) WHERE status = 'READY' AND copy_id IS NOT NULL`

---

## 5. Seeded Test Accounts (Default Password: `password123`)

| Role | Email | Status |
|---|---|---|
| `MANAGER` | `manager@example.com` | ACTIVE |
| `LIBRARIAN` | `librarian@example.com`, `librarian2@example.com` | ACTIVE |
| `LECTURER` | `lecturer1@example.com` .. `lecturer4@example.com` | ACTIVE |
| `STUDENT` | `student1@example.com` .. `student14@example.com` | ACTIVE |
| `STUDENT` | `student15@example.com` | LOCKED (for locked-account testing) |
