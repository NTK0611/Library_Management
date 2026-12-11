-- ============================================================================
-- Migration 05: CHECK Constraints & Overdue View CEIL Alignment (Sỹ - Database)
-- ============================================================================

-- 1. Thêm CHECK constraints bảo vệ toàn vẹn dữ liệu ở tầng Database
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_books_pages_positive'
  ) THEN
    ALTER TABLE "books"
      ADD CONSTRAINT "chk_books_pages_positive"
      CHECK ("pages" IS NULL OR "pages" > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_books_publish_year_valid'
  ) THEN
    ALTER TABLE "books"
      ADD CONSTRAINT "chk_books_publish_year_valid"
      CHECK ("publish_year" IS NULL OR "publish_year" >= 1000);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_authors_birth_year_valid'
  ) THEN
    ALTER TABLE "authors"
      ADD CONSTRAINT "chk_authors_birth_year_valid"
      CHECK ("birth_year" IS NULL OR "birth_year" >= 1000);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_borrow_details_renewal_count_non_negative'
  ) THEN
    ALTER TABLE "borrow_details"
      ADD CONSTRAINT "chk_borrow_details_renewal_count_non_negative"
      CHECK ("renewal_count" >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_fines_amount_non_negative'
  ) THEN
    ALTER TABLE "fines"
      ADD CONSTRAINT "chk_fines_amount_non_negative"
      CHECK ("amount" >= 0);
  END IF;
END $$;

-- 2. Đồng bộ view v_overdue_details dùng CEIL(...) khớp với backend (Math.ceil trong date.util.ts & borrow.service.ts)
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
