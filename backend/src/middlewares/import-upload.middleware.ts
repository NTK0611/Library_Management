import path from 'node:path';
import multer from 'multer';
import { AppError } from '../common/errors/app-error';
import { ErrorCode } from '../common/errors/error-code';

const ALLOWED_EXTENSIONS = new Set(['.csv', '.xlsx', '.xls']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export const importUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new AppError(400, ErrorCode.VALIDATION_ERROR, 'Only .csv, .xlsx, or .xls files are supported'));
      return;
    }
    cb(null, true);
  },
});
