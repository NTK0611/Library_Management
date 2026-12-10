-- ============================================================================
-- EXPLAIN ANALYZE Script - Kiểm tra tối ưu Index trên 14 bảng (Sỹ - Database)
-- Cách chạy:
--   docker exec -i library_postgres psql -U postgres -d library_db < database/explain-analyze.sql
-- ============================================================================

ANALYZE;

-- 1. Tìm kiếm đầu sách theo tiêu đề, năm xuất bản, ngôn ngữ và chưa soft-delete
EXPLAIN ANALYZE
SELECT b.book_id, b.isbn, b.title, b.publish_year, b.language
FROM books b
WHERE b.is_deleted = FALSE
  AND b.publish_year >= 2016
  AND b.language = 'Tiếng Anh'
ORDER BY b.created_at DESC
LIMIT 20;

-- 2. Lọc sách theo thể loại (qua bảng trung gian book_categories có index trên category_id)
EXPLAIN ANALYZE
SELECT b.book_id, b.title
FROM books b
JOIN book_categories bc ON bc.book_id = b.book_id
JOIN categories c ON c.category_id = bc.category_id
WHERE b.is_deleted = FALSE
  AND c.is_deleted = FALSE
  AND c.slug = 'khoa-hoc-may-tinh';

-- 3. Tra cứu nhanh bản sao bằng barcode (Partial Unique B-Tree index WHERE is_deleted = FALSE)
EXPLAIN ANALYZE
SELECT c.copy_id, c.barcode, c.availability_status, c.condition_status, b.title
FROM book_copies c
JOIN books b ON b.book_id = c.book_id
WHERE c.barcode = 'LIB-0001'
  AND c.is_deleted = FALSE;

-- 4. Lấy danh sách sách quá hạn qua view v_overdue_details (index return_date, due_date, status)
EXPLAIN ANALYZE
SELECT *
FROM v_overdue_details
ORDER BY overdue_days DESC;

-- 5. Lấy người đứng đầu hàng đợi đặt trước theo đầu sách (composite index book_id, status, created_at)
EXPLAIN ANALYZE
SELECT r.reservation_id, r.user_id, r.created_at
FROM reservations r
WHERE r.status = 'PENDING'
ORDER BY r.book_id, r.created_at ASC
LIMIT 10;

-- 6. Truy vấn nhật ký thao tác theo khoảng thời gian (index created_at)
EXPLAIN ANALYZE
SELECT a.audit_log_id, a.action, a.entity_type, a.created_at
FROM audit_logs a
WHERE a.created_at >= NOW() - INTERVAL '30 days'
ORDER BY a.created_at DESC
LIMIT 20;
