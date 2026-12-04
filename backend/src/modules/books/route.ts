import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { uploadSingle } from '../../middlewares/upload.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as bookController from './book.controller';
import { createBookSchema, updateBookSchema } from './book.validation';

export const booksRouter = Router();

booksRouter.get('/', bookController.getAll);
booksRouter.get('/:id', bookController.getById);
booksRouter.post('/', authMiddleware, requireRole('MANAGER'), validate(createBookSchema), bookController.create);
booksRouter.put('/:id', authMiddleware, requireRole('MANAGER'), validate(updateBookSchema), bookController.update);
booksRouter.delete('/:id', authMiddleware, requireRole('MANAGER'), bookController.deleteBook);
booksRouter.post(
  '/:id/cover',
  authMiddleware,
  requireRole('MANAGER'),
  uploadSingle,
  bookController.coverUpload,
);
