import path from 'node:path';
import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError } from '../common/errors/app-error';
import { ErrorCode } from '../common/errors/error-code';

const ALLOWED_EXTENSIONS = new Set(['.csv', '.xlsx']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export const importUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xls') {
      cb(
        new AppError(
          400,
          ErrorCode.VALIDATION_ERROR,
          'Legacy .xls format is not supported. Please save the spreadsheet as .xlsx or .csv',
        ),
      );
      return;
    }
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new AppError(400, ErrorCode.VALIDATION_ERROR, 'Only .csv or .xlsx files are supported'));
      return;
    }
    cb(null, true);
  },
});

/**
 * Parses a single `.csv` or `.xlsx` file upload (up to 5 MB) in memory and normalizes Multer
 * failures into structured 400 `AppError` responses.
 */
export const importUploadSingle = (req: Request, res: Response, next: NextFunction): void => {
  importUpload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof AppError) {
      next(err);
      return;
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(new AppError(400, ErrorCode.VALIDATION_ERROR, 'Import file must be 5 MB or smaller'));
        return;
      }
      next(new AppError(400, ErrorCode.VALIDATION_ERROR, err.message));
      return;
    }
    next(new AppError(400, ErrorCode.VALIDATION_ERROR, 'Failed to process uploaded file'));
  });
};
