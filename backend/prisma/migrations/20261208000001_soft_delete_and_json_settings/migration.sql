-- ============================================================================
-- Migration 03: Soft Delete (5 Core Entities), Partial Unique Indexes & JSON Dynamic Settings
-- ============================================================================

-- 1. Dynamic Settings: thêm kiểu JSON và mở rộng cột value sang TEXT
-- View v_overdue_details tham chiếu library_settings.value nên cần drop trước khi đổi kiểu cột rồi tạo lại
ALTER TYPE "SettingValueType" ADD VALUE IF NOT EXISTS 'JSON';

DROP VIEW IF EXISTS v_overdue_details;

ALTER TABLE "library_settings"
  ALTER COLUMN "value" TYPE TEXT;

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
  GREATEST(1, FLOOR(EXTRACT(EPOCH FROM (NOW() - bd.due_date)) / 86400)::INT) AS overdue_days,
  (
    GREATEST(1, FLOOR(EXTRACT(EPOCH FROM (NOW() - bd.due_date)) / 86400)::INT)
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

-- 2. Bổ sung cột Soft Delete cho users, categories, authors và deleted_by_id cho books, book_copies
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "is_deleted" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "deleted_by_id" TEXT;

ALTER TABLE "categories"
  ADD COLUMN IF NOT EXISTS "is_deleted" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "deleted_by_id" TEXT;

ALTER TABLE "authors"
  ADD COLUMN IF NOT EXISTS "is_deleted" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "deleted_by_id" TEXT;

ALTER TABLE "books"
  ADD COLUMN IF NOT EXISTS "deleted_by_id" TEXT;

ALTER TABLE "book_copies"
  ADD COLUMN IF NOT EXISTS "deleted_by_id" TEXT;

-- 3. Gỡ bỏ Unique Index cứng để cho phép tái sử dụng giá trị sau khi bản ghi cũ bị soft delete
DROP INDEX IF EXISTS "users_email_key";
DROP INDEX IF EXISTS "users_student_or_staff_code_key";
DROP INDEX IF EXISTS "categories_name_key";
DROP INDEX IF EXISTS "categories_slug_key";
DROP INDEX IF EXISTS "books_isbn_key";
DROP INDEX IF EXISTS "book_copies_barcode_key";

-- 4. Index tra cứu tương ứng với schema.prisma
CREATE INDEX IF NOT EXISTS "users_email_idx" ON "users"("email");
CREATE INDEX IF NOT EXISTS "users_student_or_staff_code_idx" ON "users"("student_or_staff_code");
CREATE INDEX IF NOT EXISTS "users_is_deleted_idx" ON "users"("is_deleted");

CREATE INDEX IF NOT EXISTS "categories_name_idx" ON "categories"("name");
CREATE INDEX IF NOT EXISTS "categories_slug_idx" ON "categories"("slug");
CREATE INDEX IF NOT EXISTS "categories_is_deleted_idx" ON "categories"("is_deleted");

CREATE INDEX IF NOT EXISTS "authors_is_deleted_idx" ON "authors"("is_deleted");

CREATE INDEX IF NOT EXISTS "books_isbn_idx" ON "books"("isbn");
CREATE INDEX IF NOT EXISTS "book_copies_barcode_idx" ON "book_copies"("barcode");

-- 5. Partial Unique Indexes (chỉ áp dụng unique cho các bản ghi chưa bị soft delete)
CREATE UNIQUE INDEX IF NOT EXISTS "ux_users_email_active"
  ON "users" (LOWER("email"))
  WHERE "is_deleted" = FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS "ux_users_student_or_staff_code_active"
  ON "users" ("student_or_staff_code")
  WHERE "is_deleted" = FALSE AND "student_or_staff_code" IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "ux_categories_name_active"
  ON "categories" (LOWER("name"))
  WHERE "is_deleted" = FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS "ux_categories_slug_active"
  ON "categories" ("slug")
  WHERE "is_deleted" = FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS "ux_books_isbn_active"
  ON "books" ("isbn")
  WHERE "is_deleted" = FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS "ux_book_copies_barcode_active"
  ON "book_copies" ("barcode")
  WHERE "is_deleted" = FALSE;

-- 6. Cập nhật Trigger kiểm tra thủ thư lập phiếu mượn: chặn luôn tài khoản đã bị soft delete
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
