import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as reservationController from './reservation.controller';
import { createReservationSchema } from './reservation.validation';

export const reservationsRouter = Router();

reservationsRouter.post(
  '/',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER'),
  validate(createReservationSchema),
  reservationController.createReservation,
);
reservationsRouter.delete(
  '/:id',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER'),
  reservationController.cancelReservation,
);
reservationsRouter.get(
  '/',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  reservationController.getAll,
);
reservationsRouter.get(
  '/me',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER'),
  reservationController.getMyReservations,
);

