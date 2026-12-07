import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import * as fineController from './fine.controller';

export const finesRouter = Router();

finesRouter.get(
  '/',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  fineController.getAll,
);
finesRouter.get(
  '/me',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER'),
  fineController.getMyFines,
);
finesRouter.patch(
  '/:id/pay',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  fineController.payFine,
);

