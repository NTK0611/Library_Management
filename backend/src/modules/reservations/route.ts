import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as reservationController from './reservation.controller';
import { createReservationSchema } from './reservation.validation';

export const reservationsRouter = Router();

/**
 * @swagger
 * /api/v1/reservations:
 *   post:
 *     summary: Create a reservation (STUDENT or LECTURER)
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [bookId]
 *             properties:
 *               bookId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: Reservation created with queue position
 *       400:
 *         description: Book is currently available
 *       404:
 *         description: Book not found
 *       409:
 *         description: An active reservation already exists
 */
reservationsRouter.post(
  '/',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER'),
  validate(createReservationSchema),
  reservationController.createReservation,
);

/**
 * @swagger
 * /api/v1/reservations/{id}:
 *   delete:
 *     summary: Cancel a reservation
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Reservation cancelled
 *       403:
 *         description: Members may only cancel their own reservations
 *       404:
 *         description: Reservation not found
 *       409:
 *         description: Reservation cannot be cancelled in its current state
 */
reservationsRouter.delete(
  '/:id',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER'),
  reservationController.cancelReservation,
);

/**
 * @swagger
 * /api/v1/reservations:
 *   get:
 *     summary: List reservations (LIBRARIAN or MANAGER)
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: bookId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, READY, FULFILLED, CANCELLED, EXPIRED]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           maximum: 100
 *           default: 12
 *     responses:
 *       200:
 *         description: Paginated reservations; pending entries include queue positions
 */
reservationsRouter.get(
  '/',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  reservationController.getAll,
);

/**
 * @swagger
 * /api/v1/reservations/me:
 *   get:
 *     summary: Get the authenticated user's reservations
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           maximum: 100
 *           default: 12
 *     responses:
 *       200:
 *         description: Paginated reservations belonging to the authenticated user
 */
reservationsRouter.get(
  '/me',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER'),
  reservationController.getMyReservations,
);

