-- ============================================================================
-- Library Management System — Consolidated PostgreSQL 16 Schema (14 Tables)
-- Reflects Prisma migrations 01–05:
--   01: init_14_tables
--   02: views_triggers_indexes
--   03: soft_delete_and_json_settings
--   04: drop_user_is_active
--   05: check_constraints_and_overdue_view
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS "public";

-- ============================================================================
-- 1. ENUMS
-- ============================================================================

CREATE TYPE "Role" AS ENUM ('STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER');
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'LOCKED');
CREATE TYPE "AvailabilityStatus" AS ENUM ('AVAILABLE', 'BORROWED', 'RESERVED', 'LOST', 'MAINTENANCE');
CREATE TYPE "ConditionStatus" AS ENUM ('GOOD', 'DAMAGED', 'LOST');
CREATE TYPE "BorrowDetailStatus" AS ENUM ('BORROWED', 'RETURNED', 'OVERDUE', 'LOST');
CREATE TYPE "FineReason" AS ENUM ('OVERDUE', 'DAMAGED', 'LOST');
CREATE TYPE "ReservationStatus" AS ENUM ('PENDING', 'READY', 'FULFILLED', 'CANCELLED', 'EXPIRED');
CREATE TYPE "SettingValueType" AS ENUM ('NUMBER', 'STRING', 'BOOLEAN', 'JSON');
CREATE TYPE "NotificationType" AS ENUM ('DUE_SOON', 'OVERDUE', 'RESERVATION_READY', 'RESERVATION_EXPIRED');
CREATE TYPE "NotificationStatus" AS ENUM ('SENT', 'FAILED', 'SKIPPED');

-- ============================================================================
-- 2. TABLES (12 Core Entities + 2 Junction Tables)
-- ============================================================================

CREATE TABLE "users" (
    "user_id" TEXT NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "phone" VARCHAR(20),
    "student_or_staff_code" VARCHAR(50),
    "address" VARCHAR(255),
    "avatar_url" VARCHAR(500),
    "role" "Role" NOT NULL DEFAULT 'STUDENT',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "categories" (
    "category_id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("category_id")
);

CREATE TABLE "book_categories" (
    "book_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "assigned_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_categories_pkey" PRIMARY KEY ("book_id", "category_id")
);

CREATE TABLE "authors" (
    "author_id" TEXT NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "bio" TEXT,
    "nationality" VARCHAR(100),
    "birth_year" INTEGER,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "authors_pkey" PRIMARY KEY ("author_id"),
    CONSTRAINT "chk_authors_birth_year_valid" CHECK ("birth_year" IS NULL OR "birth_year" >= 1000)
);

CREATE TABLE "book_authors" (
    "book_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "assigned_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_authors_pkey" PRIMARY KEY ("book_id", "author_id")
);

CREATE TABLE "books" (
    "book_id" TEXT NOT NULL,
    "isbn" VARCHAR(20) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "publisher" VARCHAR(150),
    "publish_year" INTEGER,
    "language" VARCHAR(50) NOT NULL DEFAULT 'Tiếng Việt',
    "pages" INTEGER,
    "cover_image_url" VARCHAR(500),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "books_pkey" PRIMARY KEY ("book_id"),
    CONSTRAINT "chk_books_pages_positive" CHECK ("pages" IS NULL OR "pages" > 0),
    CONSTRAINT "chk_books_publish_year_valid" CHECK ("publish_year" IS NULL OR "publish_year" >= 1000)
);

CREATE TABLE "book_copies" (
    "copy_id" TEXT NOT NULL,
    "book_id" TEXT NOT NULL,
    "barcode" VARCHAR(50) NOT NULL,
    "shelf_location" VARCHAR(50),
    "availability_status" "AvailabilityStatus" NOT NULL DEFAULT 'AVAILABLE',
    "condition_status" "ConditionStatus" NOT NULL DEFAULT 'GOOD',
    "acquired_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "book_copies_pkey" PRIMARY KEY ("copy_id")
);

CREATE TABLE "borrow_records" (
    "borrow_record_id" TEXT NOT NULL,
    "borrower_id" TEXT NOT NULL,
    "librarian_id" TEXT NOT NULL,
    "borrow_date" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "borrow_records_pkey" PRIMARY KEY ("borrow_record_id")
);

CREATE TABLE "borrow_details" (
    "borrow_detail_id" TEXT NOT NULL,
    "borrow_record_id" TEXT NOT NULL,
    "copy_id" TEXT NOT NULL,
    "due_date" TIMESTAMPTZ(3) NOT NULL,
    "return_date" TIMESTAMPTZ(3),
    "renewal_count" INTEGER NOT NULL DEFAULT 0,
    "status" "BorrowDetailStatus" NOT NULL DEFAULT 'BORROWED',
    "return_condition" "ConditionStatus",
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "borrow_details_pkey" PRIMARY KEY ("borrow_detail_id"),
    CONSTRAINT "chk_borrow_details_renewal_count_non_negative" CHECK ("renewal_count" >= 0)
);

CREATE TABLE "fines" (
    "fine_id" TEXT NOT NULL,
    "borrow_detail_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "amount" DECIMAL(10, 2) NOT NULL,
    "reason" "FineReason" NOT NULL,
    "description" TEXT,
    "is_paid" BOOLEAN NOT NULL DEFAULT false,
    "paid_at" TIMESTAMPTZ(3),
    "collected_by_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "fines_pkey" PRIMARY KEY ("fine_id"),
    CONSTRAINT "chk_fines_amount_non_negative" CHECK ("amount" >= 0)
);

CREATE TABLE "reservations" (
    "reservation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "book_id" TEXT NOT NULL,
    "copy_id" TEXT,
    "status" "ReservationStatus" NOT NULL DEFAULT 'PENDING',
    "reserved_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ready_at" TIMESTAMPTZ(3),
    "expires_at" TIMESTAMPTZ(3),
    "fulfilled_at" TIMESTAMPTZ(3),
    "cancelled_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "reservations_pkey" PRIMARY KEY ("reservation_id")
);

CREATE TABLE "library_settings" (
    "key" VARCHAR(100) NOT NULL,
    "value" TEXT NOT NULL,
    "value_type" "SettingValueType" NOT NULL DEFAULT 'NUMBER',
    "description" TEXT,
    "updated_by_id" TEXT,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_settings_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "audit_logs" (
    "audit_log_id" TEXT NOT NULL,
    "user_id" TEXT,
    "action" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(100) NOT NULL,
    "entity_id" VARCHAR(100),
    "details" JSONB,
    "ip_address" VARCHAR(64),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("audit_log_id")
);

CREATE TABLE "notification_logs" (
    "notification_log_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "ref_id" VARCHAR(100) NOT NULL,
    "period_key" VARCHAR(50) NOT NULL,
    "recipient_email" VARCHAR(150) NOT NULL,
    "subject" VARCHAR(255) NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'SENT',
    "error_message" TEXT,
    "sent_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_logs_pkey" PRIMARY KEY ("notification_log_id")
);

-- ============================================================================
-- 3. FOREIGN KEY CONSTRAINTS
-- ============================================================================

ALTER TABLE "book_categories" ADD CONSTRAINT "book_categories_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("book_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "book_categories" ADD CONSTRAINT "book_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "book_authors" ADD CONSTRAINT "book_authors_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("book_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "book_authors" ADD CONSTRAINT "book_authors_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "authors"("author_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "book_copies" ADD CONSTRAINT "book_copies_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("book_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "borrow_records" ADD CONSTRAINT "borrow_records_borrower_id_fkey" FOREIGN KEY ("borrower_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "borrow_records" ADD CONSTRAINT "borrow_records_librarian_id_fkey" FOREIGN KEY ("librarian_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "borrow_details" ADD CONSTRAINT "borrow_details_borrow_record_id_fkey" FOREIGN KEY ("borrow_record_id") REFERENCES "borrow_records"("borrow_record_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "borrow_details" ADD CONSTRAINT "borrow_details_copy_id_fkey" FOREIGN KEY ("copy_id") REFERENCES "book_copies"("copy_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "fines" ADD CONSTRAINT "fines_borrow_detail_id_fkey" FOREIGN KEY ("borrow_detail_id") REFERENCES "borrow_details"("borrow_detail_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "fines" ADD CONSTRAINT "fines_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "fines" ADD CONSTRAINT "fines_collected_by_id_fkey" FOREIGN KEY ("collected_by_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "reservations" ADD CONSTRAINT "reservations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("book_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_copy_id_fkey" FOREIGN KEY ("copy_id") REFERENCES "book_copies"("copy_id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "library_settings" ADD CONSTRAINT "library_settings_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "notification_logs" ADD CONSTRAINT "notification_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- 4. B-TREE, COMPOSITE & PARTIAL UNIQUE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS "users_email_idx" ON "users"("email");
CREATE INDEX IF NOT EXISTS "users_student_or_staff_code_idx" ON "users"("student_or_staff_code");
CREATE INDEX IF NOT EXISTS "users_role_idx" ON "users"("role");
CREATE INDEX IF NOT EXISTS "users_status_idx" ON "users"("status");
CREATE INDEX IF NOT EXISTS "users_full_name_idx" ON "users"("full_name");
CREATE INDEX IF NOT EXISTS "users_is_deleted_idx" ON "users"("is_deleted");

CREATE INDEX IF NOT EXISTS "categories_name_idx" ON "categories"("name");
CREATE INDEX IF NOT EXISTS "categories_slug_idx" ON "categories"("slug");
CREATE INDEX IF NOT EXISTS "categories_is_deleted_idx" ON "categories"("is_deleted");
CREATE INDEX IF NOT EXISTS "book_categories_category_id_idx" ON "book_categories"("category_id");

CREATE INDEX IF NOT EXISTS "authors_name_idx" ON "authors"("name");
CREATE INDEX IF NOT EXISTS "authors_is_deleted_idx" ON "authors"("is_deleted");
CREATE INDEX IF NOT EXISTS "book_authors_author_id_idx" ON "book_authors"("author_id");

CREATE INDEX IF NOT EXISTS "books_isbn_idx" ON "books"("isbn");
CREATE INDEX IF NOT EXISTS "books_title_idx" ON "books"("title");
CREATE INDEX IF NOT EXISTS "books_publish_year_idx" ON "books"("publish_year");
CREATE INDEX IF NOT EXISTS "books_language_idx" ON "books"("language");
CREATE INDEX IF NOT EXISTS "books_is_deleted_idx" ON "books"("is_deleted");

CREATE INDEX IF NOT EXISTS "book_copies_book_id_idx" ON "book_copies"("book_id");
CREATE INDEX IF NOT EXISTS "book_copies_barcode_idx" ON "book_copies"("barcode");
CREATE INDEX IF NOT EXISTS "book_copies_availability_status_idx" ON "book_copies"("availability_status");
CREATE INDEX IF NOT EXISTS "book_copies_condition_status_idx" ON "book_copies"("condition_status");
CREATE INDEX IF NOT EXISTS "book_copies_is_deleted_idx" ON "book_copies"("is_deleted");

CREATE INDEX IF NOT EXISTS "borrow_records_borrower_id_idx" ON "borrow_records"("borrower_id");
CREATE INDEX IF NOT EXISTS "borrow_records_librarian_id_idx" ON "borrow_records"("librarian_id");
CREATE INDEX IF NOT EXISTS "borrow_records_borrow_date_idx" ON "borrow_records"("borrow_date");

CREATE INDEX IF NOT EXISTS "borrow_details_borrow_record_id_idx" ON "borrow_details"("borrow_record_id");
CREATE INDEX IF NOT EXISTS "borrow_details_copy_id_idx" ON "borrow_details"("copy_id");
CREATE INDEX IF NOT EXISTS "borrow_details_return_date_idx" ON "borrow_details"("return_date");
CREATE INDEX IF NOT EXISTS "borrow_details_due_date_idx" ON "borrow_details"("due_date");
CREATE INDEX IF NOT EXISTS "borrow_details_status_idx" ON "borrow_details"("status");

CREATE INDEX IF NOT EXISTS "fines_user_id_is_paid_idx" ON "fines"("user_id", "is_paid");
CREATE INDEX IF NOT EXISTS "fines_borrow_detail_id_idx" ON "fines"("borrow_detail_id");

CREATE INDEX IF NOT EXISTS "reservations_book_id_status_created_at_idx" ON "reservations"("book_id", "status", "created_at");
CREATE INDEX IF NOT EXISTS "reservations_user_id_status_idx" ON "reservations"("user_id", "status");
CREATE INDEX IF NOT EXISTS "reservations_copy_id_idx" ON "reservations"("copy_id");

CREATE INDEX IF NOT EXISTS "audit_logs_user_id_idx" ON "audit_logs"("user_id");
CREATE INDEX IF NOT EXISTS "audit_logs_action_idx" ON "audit_logs"("action");
CREATE INDEX IF NOT EXISTS "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX IF NOT EXISTS "audit_logs_created_at_idx" ON "audit_logs"("created_at");

CREATE INDEX IF NOT EXISTS "notification_logs_user_id_sent_at_idx" ON "notification_logs"("user_id", "sent_at");
CREATE UNIQUE INDEX IF NOT EXISTS "notification_logs_type_ref_id_period_key_key" ON "notification_logs"("type", "ref_id", "period_key");

-- Partial Unique Indexes (Soft Delete & Concurrency Integrity)
CREATE UNIQUE INDEX IF NOT EXISTS "ux_users_email_active" ON "users" (LOWER("email")) WHERE "is_deleted" = FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS "ux_users_student_or_staff_code_active" ON "users" ("student_or_staff_code") WHERE "is_deleted" = FALSE AND "student_or_staff_code" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "ux_categories_name_active" ON "categories" (LOWER("name")) WHERE "is_deleted" = FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS "ux_categories_slug_active" ON "categories" ("slug") WHERE "is_deleted" = FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS "ux_books_isbn_active" ON "books" ("isbn") WHERE "is_deleted" = FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS "ux_book_copies_barcode_active" ON "book_copies" ("barcode") WHERE "is_deleted" = FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS "ux_active_borrow_per_copy" ON "borrow_details" ("copy_id") WHERE "return_date" IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "ux_active_reservation_user_book" ON "reservations" ("user_id", "book_id") WHERE "status" IN ('PENDING', 'READY');
CREATE UNIQUE INDEX IF NOT EXISTS "ux_active_reservation_copy" ON "reservations" ("copy_id") WHERE "status" = 'READY' AND "copy_id" IS NOT NULL;

-- ============================================================================
-- 5. VIEWS & TRIGGERS
-- ============================================================================

CREATE OR REPLACE VIEW v_book_availability AS
SELECT
  b.book_id,
  b.isbn,
  b.title,
  b.publisher,
  b.publish_year,
  b.language,
  COUNT(c.copy_id) FILTER (WHERE c.is_deleted = FALSE) AS total_copies,
  COUNT(c.copy_id) FILTER (
    WHERE c.is_deleted = FALSE
      AND c.availability_status = 'AVAILABLE'
      AND c.condition_status = 'GOOD'
  ) AS available_copies,
  COUNT(c.copy_id) FILTER (
    WHERE c.is_deleted = FALSE
      AND c.availability_status = 'BORROWED'
  ) AS borrowed_copies,
  COUNT(c.copy_id) FILTER (
    WHERE c.is_deleted = FALSE
      AND c.availability_status = 'RESERVED'
  ) AS reserved_copies,
  COUNT(c.copy_id) FILTER (
    WHERE c.is_deleted = FALSE
      AND c.condition_status IN ('DAMAGED', 'LOST')
  ) AS damaged_or_lost_copies
FROM books b
LEFT JOIN book_copies c ON c.book_id = b.book_id
WHERE b.is_deleted = FALSE
GROUP BY b.book_id, b.isbn, b.title, b.publisher, b.publish_year, b.language;

CREATE OR REPLACE VIEW v_overdue_details AS
SELECT
  bd.borrow_detail_id,
  bd.borrow_record_id,
  br.borrow_date,
  bd.due_date,
  bd.renewal_count,
  u.user_id AS borrower_id,
  u.full_name AS borrower_name,
  u.email AS borrower_email,
  u.phone AS borrower_phone,
  u.role AS borrower_role,
  c.copy_id,
  c.barcode,
  b.book_id,
  b.isbn,
  b.title AS book_title,
  GREATEST(1, CEIL(EXTRACT(EPOCH FROM (NOW() - bd.due_date)) / 86400)::INT) AS overdue_days,
  (
    GREATEST(1, CEIL(EXTRACT(EPOCH FROM (NOW() - bd.due_date)) / 86400)::INT)
    * COALESCE(
        (SELECT NULLIF(ls.value, '')::NUMERIC FROM library_settings ls WHERE ls.key = 'FINE_PER_DAY'),
        5000
      )
  )::NUMERIC(10, 2) AS estimated_fine
FROM borrow_details bd
JOIN borrow_records br ON br.borrow_record_id = bd.borrow_record_id
JOIN users u ON u.user_id = br.borrower_id
JOIN book_copies c ON c.copy_id = bd.copy_id
JOIN books b ON b.book_id = c.book_id
WHERE bd.return_date IS NULL
  AND bd.status IN ('BORROWED', 'OVERDUE')
  AND bd.due_date < NOW();

CREATE OR REPLACE FUNCTION fn_check_borrow_librarian_role()
RETURNS TRIGGER AS $$
DECLARE
  v_role "Role";
  v_status "UserStatus";
  v_is_deleted BOOLEAN;
BEGIN
  SELECT role, status, is_deleted INTO v_role, v_status, v_is_deleted
  FROM users
  WHERE user_id = NEW.librarian_id;

  IF v_role IS NULL OR v_is_deleted THEN
    RAISE EXCEPTION 'Librarian user % does not exist or has been deleted', NEW.librarian_id;
  END IF;

  IF v_role NOT IN ('LIBRARIAN', 'MANAGER') THEN
    RAISE EXCEPTION 'User % with role % is not permitted to issue borrow records (requires LIBRARIAN or MANAGER)',
      NEW.librarian_id, v_role;
  END IF;

  IF v_status <> 'ACTIVE' THEN
    RAISE EXCEPTION 'Librarian user % is not ACTIVE', NEW.librarian_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_check_borrow_librarian_role ON borrow_records;
CREATE TRIGGER trg_check_borrow_librarian_role
BEFORE INSERT OR UPDATE OF librarian_id ON borrow_records
FOR EACH ROW
EXECUTE FUNCTION fn_check_borrow_librarian_role();
