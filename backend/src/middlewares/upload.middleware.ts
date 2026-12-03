import fs from 'node:fs';
import path from 'node:path';
import { NextFunction, Request, RequestHandler, Response } from 'express';
import multer from 'multer';
import { AppError } from '../common/errors/app-error';
import { ErrorCode } from '../common/errors/error-code';

const coverUploadDirectory = path.resolve(__dirname, '../../uploads/covers');
const allowedTypes = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      fs.mkdir(coverUploadDirectory, { recursive: true }, (error) => {
        callback(error, coverUploadDirectory);
      });
    },
    filename: (_req, file, callback) => {
      const originalName = path.basename(file.originalname).replace(/\s+/g, '-').toLowerCase();
      callback(null, `${Date.now()}-${originalName}`);
    },
  }),
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.get(extension) !== file.mimetype) {
      callback(new AppError(
        400,
        ErrorCode.VALIDATION_ERROR,
        'Only image files are allowed (jpg, jpeg, png, webp)',
      ));
      return;
    }
    callback(null, true);
  },
  limits: { fileSize: 2 * 1024 * 1024 },
});

const multerUploadSingle = upload.single('cover');

export const uploadSingle: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  multerUploadSingle(req, res, (error?: unknown) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      next(new AppError(400, ErrorCode.VALIDATION_ERROR, 'File size must not exceed 2MB'));
      return;
    }
    next(error);
  });
};

