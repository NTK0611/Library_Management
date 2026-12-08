import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as borrowController from './borrow.controller';
import { createBorrowSchema, renewSchema, returnBorrowSchema } from './borrow.validation';

export const borrowRecordsRouter = Router();

borrowRecordsRouter.post(
  '/',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  validate(createBorrowSchema),
  borrowController.createBorrow,
);
borrowRecordsRouter.post(
  '/:id/return',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  validate(returnBorrowSchema),
  borrowController.returnBorrow,
);
borrowRecordsRouter.post(
  '/:id/renew',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER'),
  validate(renewSchema),
  borrowController.renewBorrow,
);
borrowRecordsRouter.get(
  '/',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  borrowController.getAll,
);
borrowRecordsRouter.get(
  '/me',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER'),
  borrowController.getMyBorrows,
);
borrowRecordsRouter.get(
  '/overdue',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  borrowController.getOverdue,
);

