-- ============================================================================
-- EXPLAIN ANALYZE Script — Index verification across the 14-table schema
-- Usage:
--   docker exec -i library_postgres psql -U postgres -d library_db < database/explain-analyze.sql
-- ============================================================================

ANALYZE;

-- 1. Search active books by publish year and language, ordered by creation date
EXPLAIN ANALYZE
SELECT b.book_id, b.isbn, b.title, b.publish_year, b.language
FROM books b
WHERE b.is_deleted = FALSE
  AND b.publish_year >= 2016
  AND b.language = 'Tiếng Anh'
ORDER BY b.created_at DESC
LIMIT 20;

-- 2. Filter books by category slug via the book_categories junction table
EXPLAIN ANALYZE
SELECT b.book_id, b.title
FROM books b
JOIN book_categories bc ON bc.book_id = b.book_id
JOIN categories c ON c.category_id = bc.category_id
WHERE b.is_deleted = FALSE
  AND c.is_deleted = FALSE
  AND c.slug = 'khoa-hoc-may-tinh';

-- 3. Lookup active copy by barcode (uses partial unique B-Tree index WHERE is_deleted = FALSE)
EXPLAIN ANALYZE
SELECT c.copy_id, c.barcode, c.availability_status, c.condition_status, b.title
FROM book_copies c
JOIN books b ON b.book_id = c.book_id
WHERE c.barcode = 'LIB-0001'
  AND c.is_deleted = FALSE;

-- 4. Query overdue borrow details through v_overdue_details view
EXPLAIN ANALYZE
SELECT *
FROM v_overdue_details
ORDER BY overdue_days DESC;

-- 5. Fetch FIFO reservation queue head per book (composite index on book_id, status, created_at)
EXPLAIN ANALYZE
SELECT r.reservation_id, r.user_id, r.created_at
FROM reservations r
WHERE r.status = 'PENDING'
ORDER BY r.book_id, r.created_at ASC
LIMIT 10;

-- 6. Query recent audit trail entries within a time window (index on created_at)
EXPLAIN ANALYZE
SELECT a.audit_log_id, a.action, a.entity_type, a.created_at
FROM audit_logs a
WHERE a.created_at >= NOW() - INTERVAL '30 days'
ORDER BY a.created_at DESC
LIMIT 20;
