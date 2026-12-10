import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import { env } from './env.config';

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Library Management System API (V6)',
    version: '1.0.0',
    description:
      'REST API (/api/v1) cho Hệ thống Quản lý Thư viện 14 bảng – TypeScript + Zod + Prisma + pnpm (Sỹ: Database & Data/Integration APIs; Kiệt: Core Business & Auth APIs).',
  },
  servers: [
    { url: `http://localhost:${env.port}/api/v1`, description: 'Local Development Server' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string' },
          errorCode: { type: 'string' },
        },
      },
      CategoryInput: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', example: 'Khoa học máy tính' },
          slug: { type: 'string', example: 'khoa-hoc-may-tinh' },
          description: { type: 'string' },
        },
      },
      AuthorInput: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', example: 'Robert C. Martin' },
          bio: { type: 'string' },
          nationality: { type: 'string', example: 'Mỹ' },
          birthYear: { type: 'integer', example: 1952 },
        },
      },
      CopyCreateInput: {
        type: 'object',
        required: ['bookId', 'barcode'],
        properties: {
          bookId: { type: 'string', format: 'uuid' },
          barcode: { type: 'string', example: 'LIB-0201' },
          shelfLocation: { type: 'string', example: 'A-01-1' },
          conditionStatus: { type: 'string', enum: ['GOOD', 'DAMAGED', 'LOST'] },
          notes: { type: 'string' },
        },
      },
      CopyUpdateInput: {
        type: 'object',
        properties: {
          shelfLocation: { type: 'string' },
          availabilityStatus: { type: 'string', enum: ['AVAILABLE', 'BORROWED', 'RESERVED', 'LOST', 'MAINTENANCE'] },
          conditionStatus: { type: 'string', enum: ['GOOD', 'DAMAGED', 'LOST'] },
          notes: { type: 'string' },
        },
      },
      UserCreateInput: {
        type: 'object',
        required: ['email', 'password', 'fullName', 'role'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8 },
          fullName: { type: 'string' },
          phone: { type: 'string' },
          studentOrStaffCode: { type: 'string' },
          address: { type: 'string' },
          role: { type: 'string', enum: ['STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER'] },
        },
      },
      ProfileUpdateInput: {
        type: 'object',
        properties: {
          fullName: { type: 'string' },
          phone: { type: 'string' },
          address: { type: 'string' },
          avatarUrl: { type: 'string' },
          currentPassword: { type: 'string' },
          newPassword: { type: 'string', minLength: 8 },
        },
      },
      SettingUpdateInput: {
        type: 'object',
        required: ['value'],
        properties: {
          value: { type: 'string', example: '5000' },
          description: { type: 'string' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'Users', description: 'Quản lý người dùng & hồ sơ cá nhân (Sỹ)' },
    { name: 'Categories', description: 'CRUD thể loại sách N-N (Sỹ)' },
    { name: 'Authors', description: 'CRUD tác giả N-N (Sỹ)' },
    { name: 'Copies', description: 'Quản lý bản sao vật lý, barcode & soft delete (Sỹ)' },
    { name: 'Settings', description: 'Cấu hình quy định thư viện động (Sỹ)' },
    { name: 'AuditLogs', description: 'Nhật ký thao tác hệ thống (Sỹ)' },
    { name: 'Reports', description: 'Báo cáo thống kê cho Manager (Sỹ)' },
    { name: 'Imports', description: 'Import đầu sách & bản sao CSV/Excel có dryRun (Sỹ)' },
  ],
  paths: {
    '/users': {
      get: {
        tags: ['Users'],
        summary: 'Danh sách người dùng (lọc role, status, keyword) [MANAGER]',
        parameters: [
          { name: 'role', in: 'query', schema: { type: 'string', enum: ['STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER'] } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['ACTIVE', 'LOCKED'] } },
          { name: 'keyword', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'Danh sách user phân trang' } },
      },
      post: {
        tags: ['Users'],
        summary: 'Tạo tài khoản mới [MANAGER]',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/UserCreateInput' } } } },
        responses: { 201: { description: 'Tạo thành công' }, 409: { description: 'Email hoặc mã sinh viên/nhân viên đã tồn tại' } },
      },
    },
    '/users/me': {
      get: {
        tags: ['Users'],
        summary: 'Xem hồ sơ cá nhân [Authenticated]',
        responses: { 200: { description: 'Thông tin hồ sơ' } },
      },
      put: {
        tags: ['Users'],
        summary: 'Cập nhật hồ sơ & đổi mật khẩu [Authenticated]',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ProfileUpdateInput' } } } },
        responses: { 200: { description: 'Cập nhật thành công' } },
      },
    },
    '/users/{id}': {
      get: {
        tags: ['Users'],
        summary: 'Chi tiết người dùng theo ID [MANAGER]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Thông tin chi tiết người dùng' }, 404: { description: 'Không tìm thấy' } },
      },
    },
    '/users/{id}/status': {
      patch: {
        tags: ['Users'],
        summary: 'Khóa / mở khóa tài khoản [MANAGER]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: { status: { type: 'string', enum: ['ACTIVE', 'LOCKED'] } },
              },
            },
          },
        },
        responses: { 200: { description: 'Cập nhật trạng thái thành công' } },
      },
    },
    '/categories': {
      get: {
        tags: ['Categories'],
        summary: 'Danh sách thể loại [Authenticated]',
        parameters: [{ name: 'keyword', in: 'query', schema: { type: 'string' } }],
        responses: { 200: { description: 'Danh sách thể loại kèm số đầu sách' } },
      },
      post: {
        tags: ['Categories'],
        summary: 'Tạo thể loại mới [MANAGER]',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CategoryInput' } } } },
        responses: { 201: { description: 'Tạo thành công' } },
      },
    },
    '/categories/{id}': {
      get: {
        tags: ['Categories'],
        summary: 'Chi tiết thể loại [Authenticated]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Chi tiết thể loại' } },
      },
      put: {
        tags: ['Categories'],
        summary: 'Cập nhật thể loại [MANAGER]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CategoryInput' } } } },
        responses: { 200: { description: 'Cập nhật thành công' } },
      },
      delete: {
        tags: ['Categories'],
        summary: 'Xóa thể loại (trả 409 nếu còn bản ghi trong book_categories) [MANAGER]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Đã xóa' }, 409: { description: 'Thể loại đang được gán cho đầu sách' } },
      },
    },
    '/authors': {
      get: {
        tags: ['Authors'],
        summary: 'Danh sách tác giả [Authenticated]',
        parameters: [
          { name: 'keyword', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'Danh sách tác giả phân trang' } },
      },
      post: {
        tags: ['Authors'],
        summary: 'Thêm tác giả mới [MANAGER]',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthorInput' } } } },
        responses: { 201: { description: 'Tạo thành công' } },
      },
    },
    '/authors/{id}': {
      get: {
        tags: ['Authors'],
        summary: 'Chi tiết tác giả [Authenticated]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Chi tiết tác giả' } },
      },
      put: {
        tags: ['Authors'],
        summary: 'Cập nhật tác giả [MANAGER]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthorInput' } } } },
        responses: { 200: { description: 'Cập nhật thành công' } },
      },
      delete: {
        tags: ['Authors'],
        summary: 'Xóa tác giả (trả 409 nếu còn bản ghi trong book_authors) [MANAGER]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Đã xóa' }, 409: { description: 'Tác giả đang được liên kết với sách' } },
      },
    },
    '/copies': {
      get: {
        tags: ['Copies'],
        summary: 'Danh sách bản sao vật lý [LIBRARIAN, MANAGER]',
        parameters: [
          { name: 'bookId', in: 'query', schema: { type: 'string' } },
          { name: 'availabilityStatus', in: 'query', schema: { type: 'string', enum: ['AVAILABLE', 'BORROWED', 'RESERVED', 'LOST', 'MAINTENANCE'] } },
          { name: 'conditionStatus', in: 'query', schema: { type: 'string', enum: ['GOOD', 'DAMAGED', 'LOST'] } },
          { name: 'keyword', in: 'query', schema: { type: 'string' } },
          { name: 'includeDeleted', in: 'query', schema: { type: 'boolean' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'Danh sách bản sao phân trang' } },
      },
      post: {
        tags: ['Copies'],
        summary: 'Thêm bản sao vật lý mới [LIBRARIAN, MANAGER]',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CopyCreateInput' } } } },
        responses: { 201: { description: 'Tạo thành công' }, 409: { description: 'Barcode đã tồn tại' } },
      },
    },
    '/copies/barcode/{code}': {
      get: {
        tags: ['Copies'],
        summary: 'Tra cứu nhanh bản sao khi quét barcode [LIBRARIAN, MANAGER]',
        parameters: [{ name: 'code', in: 'path', required: true, schema: { type: 'string', example: 'LIB-0001' } }],
        responses: { 200: { description: 'Thông tin bản sao kèm sách và giao dịch hiện tại' }, 404: { description: 'Không tìm thấy barcode' } },
      },
    },
    '/copies/{id}': {
      get: {
        tags: ['Copies'],
        summary: 'Chi tiết bản sao theo ID [LIBRARIAN, MANAGER]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Chi tiết bản sao' }, 404: { description: 'Không tìm thấy' } },
      },
      patch: {
        tags: ['Copies'],
        summary: 'Cập nhật trạng thái / tình trạng / vị trí bản sao [LIBRARIAN, MANAGER]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CopyUpdateInput' } } } },
        responses: { 200: { description: 'Cập nhật thành công' } },
      },
      delete: {
        tags: ['Copies'],
        summary: 'Xóa bản sao (Soft Delete nếu đã có lịch sử giao dịch) [LIBRARIAN, MANAGER]',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Đã xóa mềm hoặc xóa vật lý' }, 409: { description: 'Bản sao đang được mượn hoặc giữ đặt trước' } },
      },
    },
    '/settings': {
      get: {
        tags: ['Settings'],
        summary: 'Xem toàn bộ quy định thư viện [MANAGER]',
        responses: { 200: { description: 'Danh sách 9+ tham số quy định' } },
      },
    },
    '/settings/{key}': {
      put: {
        tags: ['Settings'],
        summary: 'Cập nhật tham số quy định [MANAGER]',
        parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string', example: 'FINE_PER_DAY' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/SettingUpdateInput' } } } },
        responses: { 200: { description: 'Cập nhật thành công' } },
      },
    },
    '/audit-logs': {
      get: {
        tags: ['AuditLogs'],
        summary: 'Xem nhật ký thao tác hệ thống [MANAGER]',
        parameters: [
          { name: 'userId', in: 'query', schema: { type: 'string' } },
          { name: 'action', in: 'query', schema: { type: 'string' } },
          { name: 'entityType', in: 'query', schema: { type: 'string' } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'Danh sách audit logs phân trang' } },
      },
    },
    '/reports/summary': {
      get: {
        tags: ['Reports'],
        summary: 'Báo cáo thống kê tổng quan thư viện [MANAGER]',
        responses: { 200: { description: 'Số liệu tổng hợp sách, bản sao, độc giả, mượn trả, quá hạn, phạt' } },
      },
    },
    '/reports/top-books': {
      get: {
        tags: ['Reports'],
        summary: 'Top đầu sách được mượn nhiều nhất [MANAGER]',
        parameters: [
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
        ],
        responses: { 200: { description: 'Danh sách top đầu sách kèm lượt mượn' } },
      },
    },
    '/imports/template': {
      get: {
        tags: ['Imports'],
        summary: 'Tải file mẫu import CSV hoặc Excel [MANAGER]',
        parameters: [{ name: 'format', in: 'query', schema: { type: 'string', enum: ['csv', 'xlsx'], default: 'xlsx' } }],
        responses: { 200: { description: 'File mẫu để điền dữ liệu' } },
      },
    },
    '/imports/books': {
      post: {
        tags: ['Imports'],
        summary: 'Import đầu sách & bản sao từ CSV/Excel (hỗ trợ ?dryRun=true) [MANAGER]',
        parameters: [{ name: 'dryRun', in: 'query', schema: { type: 'boolean', default: false } }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: { file: { type: 'string', format: 'binary' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Kết quả kiểm tra (dryRun) hoặc kết quả import' } },
      },
    },
  },
};

export const setupSwagger = (app: Express): void => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get('/api-docs.json', (_req, res) => {
    res.json(swaggerSpec);
  });
};
