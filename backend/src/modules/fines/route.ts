import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import * as fineController from './fine.controller';

export const finesRouter = Router();

/**
 * @swagger
 * /api/v1/fines:
 *   get:
 *     summary: List fines (LIBRARIAN or MANAGER)
 *     tags: [Fines]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: isPaid
 *         schema:
 *           type: string
 *           enum: ['true', 'false']
 *       - in: query
 *         name: reason
 *         schema:
 *           type: string
 *           enum: [OVERDUE, DAMAGED, LOST]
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
 *         description: Paginated list of fines
 */
finesRouter.get(
  '/',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  fineController.getAll,
);

/**
 * @swagger
 * /api/v1/fines/me:
 *   get:
 *     summary: Get the authenticated user's fines
 *     tags: [Fines]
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
 *         description: Paginated fines belonging to the authenticated user
 */
finesRouter.get(
  '/me',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER'),
  fineController.getMyFines,
);

/**
 * @swagger
 * /api/v1/fines/{id}/pay:
 *   patch:
 *     summary: Mark a fine as paid (LIBRARIAN or MANAGER)
 *     tags: [Fines]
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
 *         description: Fine payment recorded
 *       404:
 *         description: Fine not found
 *       409:
 *         description: Fine has already been paid
 */
finesRouter.patch(
  '/:id/pay',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  fineController.payFine,
);

