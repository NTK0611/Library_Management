-- ============================================================================
-- Library Management System — Base SQL Seed Data
-- ============================================================================
-- NOTE: For the full realistic dataset (22 bcrypt-hashed users across 4 roles,
-- 8 categories, 15 authors, 35 books, 119 physical copies, 105+ borrow details,
-- fines, 12 reservations, 55 audit logs, and notification logs), run:
--
--   cd backend && pnpm db:seed
--
-- Source script: backend/prisma/seed.ts
-- ============================================================================

-- 1. Standard Library Policy Settings (9 keys)
INSERT INTO "library_settings" ("key", "value", "value_type", "description", "updated_at")
VALUES
  ('STUDENT_MAX_BOOKS', '5', 'NUMBER', 'Số sách tối đa sinh viên được mượn cùng lúc', NOW()),
  ('STUDENT_LOAN_DAYS', '14', 'NUMBER', 'Số ngày mượn tối đa cho sinh viên', NOW()),
  ('STUDENT_MAX_RENEWALS', '1', 'NUMBER', 'Số lần gia hạn tối đa cho sinh viên', NOW()),
  ('LECTURER_MAX_BOOKS', '10', 'NUMBER', 'Số sách tối đa giảng viên được mượn cùng lúc', NOW()),
  ('LECTURER_LOAN_DAYS', '30', 'NUMBER', 'Số ngày mượn tối đa cho giảng viên', NOW()),
  ('LECTURER_MAX_RENEWALS', '2', 'NUMBER', 'Số lần gia hạn tối đa cho giảng viên', NOW()),
  ('FINE_PER_DAY', '5000', 'NUMBER', 'Mức phạt trễ hạn mỗi ngày (VNĐ)', NOW()),
  ('RESERVE_HOLD_DAYS', '3', 'NUMBER', 'Số ngày giữ sách khi đặt trước sẵn sàng', NOW()),
  ('REMIND_BEFORE_DAYS', '2', 'NUMBER', 'Số ngày gửi email nhắc trước hạn trả', NOW())
ON CONFLICT ("key") DO UPDATE
SET
  "value" = EXCLUDED."value",
  "value_type" = EXCLUDED."value_type",
  "description" = EXCLUDED."description",
  "updated_at" = NOW();

-- 2. Base Book Categories (8 categories)
INSERT INTO "categories" ("category_id", "name", "slug", "description", "created_at", "updated_at")
VALUES
  ('cat-0001-cs', 'Khoa học máy tính', 'khoa-hoc-may-tinh', 'Lập trình, thuật toán, hệ điều hành, cơ sở dữ liệu và AI', NOW(), NOW()),
  ('cat-0002-se', 'Kỹ thuật phần mềm', 'ky-thuat-phan-mem', 'Kiến trúc phần mềm, kiểm thử, DevOps và quản lý dự án', NOW(), NOW()),
  ('cat-0003-math', 'Toán học & Thống kê', 'toan-hoc-thong-ke', 'Giải tích, đại số tuyến tính, xác suất và thống kê ứng dụng', NOW(), NOW()),
  ('cat-0004-econ', 'Kinh tế & Quản trị', 'kinh-te-quan-tri', 'Kinh tế học, tài chính, khởi nghiệp và quản trị doanh nghiệp', NOW(), NOW()),
  ('cat-0005-lit', 'Văn học', 'van-hoc', 'Văn học Việt Nam và văn học thế giới kinh điển', NOW(), NOW()),
  ('cat-0006-hist', 'Lịch sử & Xã hội', 'lich-su-xa-hoi', 'Lịch sử thế giới, lịch sử Việt Nam và xã hội học', NOW(), NOW()),
  ('cat-0007-lang', 'Ngoại ngữ', 'ngoai-ngu', 'Tiếng Anh học thuật, IELTS, TOEFL và ngôn ngữ chuyên ngành', NOW(), NOW()),
  ('cat-0008-psy', 'Tâm lý & Kỹ năng', 'tam-ly-ky-nang', 'Tâm lý học ứng dụng, tư duy phản biện và kỹ năng mềm', NOW(), NOW())
ON CONFLICT DO NOTHING;

-- 3. Base Authors (15 authors)
INSERT INTO "authors" ("author_id", "name", "nationality", "birth_year", "bio", "created_at", "updated_at")
VALUES
  ('aut-0001', 'Robert C. Martin', 'Mỹ', 1952, 'Tác giả nổi tiếng với Clean Code và Clean Architecture', NOW(), NOW()),
  ('aut-0002', 'Martin Kleppmann', 'Anh', 1984, 'Nhà nghiên cứu hệ thống phân tán tại Đại học Cambridge', NOW(), NOW()),
  ('aut-0003', 'Thomas H. Cormen', 'Mỹ', 1956, 'Đồng tác giả cuốn Introduction to Algorithms (CLRS)', NOW(), NOW()),
  ('aut-0004', 'Martin Fowler', 'Anh', 1963, 'Chuyên gia về kiến trúc phần mềm và Refactoring', NOW(), NOW()),
  ('aut-0005', 'Eric Evans', 'Mỹ', 1962, 'Tác giả cuốn Domain-Driven Design', NOW(), NOW()),
  ('aut-0006', 'Andrew S. Tanenbaum', 'Mỹ', 1944, 'Giáo sư khoa học máy tính về Hệ điều hành và Mạng máy tính', NOW(), NOW()),
  ('aut-0007', 'Ian Goodfellow', 'Mỹ', 1987, 'Tác giả sách Deep Learning và người đề xuất GAN', NOW(), NOW()),
  ('aut-0008', 'Daniel Kahneman', 'Israel', 1934, 'Nhà tâm lý học đạt giải Nobel Kinh tế năm 2002', NOW(), NOW()),
  ('aut-0009', 'Yuval Noah Harari', 'Israel', 1976, 'Sử gia tác giả Sapiens và Homo Deus', NOW(), NOW()),
  ('aut-0010', 'Nguyễn Nhật Ánh', 'Việt Nam', 1955, 'Nhà văn nổi tiếng với nhiều tác phẩm văn học Việt Nam', NOW(), NOW()),
  ('aut-0011', 'Nam Cao', 'Việt Nam', 1915, 'Nhà văn hiện thực xuất sắc của văn học Việt Nam', NOW(), NOW()),
  ('aut-0012', 'N. Gregory Mankiw', 'Mỹ', 1958, 'Giáo sư kinh tế học tại Đại học Harvard', NOW(), NOW()),
  ('aut-0013', 'Gilbert Strang', 'Mỹ', 1934, 'Giáo sư Toán học tại MIT, tác giả giáo trình Đại số tuyến tính', NOW(), NOW()),
  ('aut-0014', 'Raymond Murphy', 'Anh', 1946, 'Tác giả bộ sách ngữ pháp tiếng Anh English Grammar in Use', NOW(), NOW()),
  ('aut-0015', 'Cal Newport', 'Mỹ', 1982, 'Giáo sư Khoa học máy tính và tác giả Deep Work', NOW(), NOW())
ON CONFLICT DO NOTHING;
