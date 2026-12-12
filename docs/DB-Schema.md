# Database Schema Documentation (14 Tables)

**Owner:** Phan Tiến Sỹ (Database + Data & Integration Backend Services)  
**DBMS:** PostgreSQL 16 (Docker Compose) + Prisma ORM (`backend/prisma/schema.prisma`)  
**Scale:** 14 tables (12 core entities + 2 pure junction tables `book_categories` and `book_authors`), 120+ columns, normalized to **3NF / BCNF / 4NF**.  
**Artifacts:**
- Consolidated SQL DDL: [database/schema.sql](../database/schema.sql)
- Base SQL Seed Data: [database/seed-data.sql](../database/seed-data.sql) (full realistic 100+ record seed: [backend/prisma/seed.ts](../backend/prisma/seed.ts))
- Conceptual ER Diagram: [database/ER-diagram.png](../database/ER-diagram.png)
- Relational Schema Diagram: [database/relational-schema.png](../database/relational-schema.png)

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
| 1 | `User` | `users` | `user_id` (UUID) | Partial unique (`WHERE is_deleted = false`) on `LOWER(email)` and `student_or_staff_code`. `Role` enum (4 roles), `UserStatus` (`ACTIVE`/`LOCKED`). Soft delete (`is_deleted`, `deleted_at`, `deleted_by_id`). |
| 2 | `Category` | `categories` | `category_id` (UUID) | Partial unique (`WHERE is_deleted = false`) on `LOWER(name)` and `slug`. Many-to-many with `books` via `book_categories`. Supports soft delete. |
| 3 | `BookCategory` | `book_categories` | `(book_id, category_id)` | Pure N–N junction table. `ON DELETE CASCADE` (Book), `ON DELETE RESTRICT` (Category). |
| 4 | `Author` | `authors` | `author_id` (UUID) | Stores author metadata (`name`, `bio`, `nationality`, `birth_year`). `CHECK (birth_year IS NULL OR birth_year >= 1000)`. Supports soft delete. |
| 5 | `BookAuthor` | `book_authors` | `(book_id, author_id)` | Pure N–N junction table. `ON DELETE CASCADE` (Book), `ON DELETE RESTRICT` (Author). |
| 6 | `Book` | `books` | `book_id` (UUID) | Partial unique (`WHERE is_deleted = false`) on `isbn`. `CHECK (pages IS NULL OR pages > 0)` and `CHECK (publish_year IS NULL OR publish_year >= 1000)`. Soft delete + indexes on `isbn`, `title`, `publish_year`, `language`, `is_deleted`. |
| 7 | `BookCopy` | `book_copies` | `copy_id` (UUID) | Partial unique (`WHERE is_deleted = false`) on `barcode`. Soft delete. `AvailabilityStatus` and `ConditionStatus` enums. |
| 8 | `BorrowRecord` | `borrow_records` | `borrow_record_id` (UUID) | Borrow transaction header. Trigger enforces that `librarian_id` belongs to an `ACTIVE`, non-deleted `LIBRARIAN` or `MANAGER`. |
| 9 | `BorrowDetail` | `borrow_details` | `borrow_detail_id` (UUID) | Per-copy loan line item. `CHECK (renewal_count >= 0)`. Partial unique index guarantees a physical copy cannot be actively borrowed twice concurrently. |
| 10 | `Fine` | `fines` | `fine_id` (UUID) | Monetary penalty (`Decimal(10,2)`), `CHECK (amount >= 0)`, reason (`OVERDUE`/`DAMAGED`/`LOST`), payment status, and collector reference. |
| 11 | `Reservation` | `reservations` | `reservation_id` (UUID) | FIFO reservation queue. Composite index `(book_id, status, created_at)` + partial unique indexes for active queue and copy hold. |
| 12 | `LibrarySetting` | `library_settings` | `key` (VARCHAR) | Stores 9 dynamic library policy parameters (`STUDENT_MAX_BOOKS`, `FINE_PER_DAY`, etc.) supporting `NUMBER`, `STRING`, `BOOLEAN`, and `JSON` (`TEXT` value column). |
| 13 | `AuditLog` | `audit_logs` | `audit_log_id` (UUID) | System-wide audit trail recording actor, action, target entity, JSONB `details`, and `ip_address`. |
| 14 | `NotificationLog` | `notification_logs` | `notification_log_id` (UUID) | Email reminder delivery log. Unique `(type, ref_id, period_key)` prevents duplicate sends. |

---

## 3. Normalization Analysis (3NF / 4NF)

- **1NF:** All columns store atomic values; multi-valued relationships such as multiple categories and authors per book are decomposed into `book_categories` and `book_authors`.
- **2NF:** Composite-key junction tables (`book_categories`, `book_authors`) contain only attributes fully dependent on the entire composite primary key.
- **3NF:** No transitive dependencies: bibliographic book metadata (`books`) is separated from physical copy inventory (`book_copies`); borrow headers (`borrow_records`) are separated from per-copy loan items (`borrow_details`); policy rules are centralized in `library_settings`; redundant `users.is_active` was dropped in Migration 04 in favor of `users.status`.
- **4NF:** Two independent multi-valued relationships `(Book <-> Category)` and `(Book <-> Author)` are separated into distinct junction tables (`book_categories`, `book_authors`), eliminating multi-valued dependencies (MVDs).

---

## 4. Migrations, Views, Triggers, CHECK Constraints & Partial Unique Indexes

Committed migrations under `backend/prisma/migrations/`:
1. `20261127000001_init_14_tables` — Core 14 tables, enums, B-Tree indexes, and foreign keys.
2. `20261127000002_views_triggers_indexes` — Views (`v_book_availability`, `v_overdue_details`), role trigger, and concurrency partial unique indexes.
3. `20261208000001_soft_delete_and_json_settings` — Soft delete across 5 core entities, soft-delete-aware partial unique indexes, `SettingValueType.JSON`, and `TEXT` setting values.
4. `20261208000002_drop_user_is_active` — Removed redundant `users.is_active` column and sync trigger to preserve strict 3NF.
5. `20261211000001_check_constraints_and_overdue_view` — Added 5 SQL `CHECK` constraints and aligned `v_overdue_details` to use `CEIL(...)` matching backend overdue calculation.

### Key Database Objects
1. **View `v_book_availability`**: Aggregates `total_copies`, `available_copies`, `borrowed_copies`, `reserved_copies`, and `damaged_or_lost_copies` for every non-deleted book (`is_deleted = false`).
2. **View `v_overdue_details`**: Lists all unreturned overdue copies with computed `overdue_days` (`GREATEST(1, CEIL(...))`) and `estimated_fine` dynamically read from `FINE_PER_DAY` in `library_settings`.
3. **Trigger `trg_check_borrow_librarian_role`**: Prevents inserting or updating `borrow_records` if `librarian_id` does not reference an `ACTIVE`, non-deleted user with role `LIBRARIAN` or `MANAGER`.
4. **`CHECK` Constraints**:
   - `chk_books_pages_positive`: `pages IS NULL OR pages > 0`
   - `chk_books_publish_year_valid`: `publish_year IS NULL OR publish_year >= 1000`
   - `chk_authors_birth_year_valid`: `birth_year IS NULL OR birth_year >= 1000`
   - `chk_borrow_details_renewal_count_non_negative`: `renewal_count >= 0`
   - `chk_fines_amount_non_negative`: `amount >= 0`
5. **Partial Unique Indexes**:
   - `ux_users_email_active`: `(LOWER(email)) WHERE is_deleted = FALSE`
   - `ux_users_student_or_staff_code_active`: `(student_or_staff_code) WHERE is_deleted = FALSE AND student_or_staff_code IS NOT NULL`
   - `ux_categories_name_active` / `ux_categories_slug_active` (`WHERE is_deleted = FALSE`)
   - `ux_books_isbn_active` (`WHERE is_deleted = FALSE`)
   - `ux_book_copies_barcode_active` (`WHERE is_deleted = FALSE`)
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
