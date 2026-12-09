import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as borrowController from './borrow.controller';
import { createBorrowSchema, renewSchema, returnBorrowSchema } from './borrow.validation';

export const borrowRecordsRouter = Router();

/**
 * @swagger
 * /api/v1/borrow-records:
 *   post:
 *     summary: Create a borrow record (LIBRARIAN or MANAGER)
 *     tags: [Borrow Records]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [borrowerId, copyIds]
 *             properties:
 *               borrowerId:
 *                 type: string
 *                 format: uuid
 *               copyIds:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 10
 *                 items:
 *                   type: string
 *                   format: uuid
 *     responses:
 *       201:
 *         description: Borrow record created
 *       403:
 *         description: Borrower is locked or role is not permitted
 *       422:
 *         description: Borrow limit exceeded, unpaid fines, or copy unavailable
 */
borrowRecordsRouter.post(
  '/',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  validate(createBorrowSchema),
  borrowController.createBorrow,
);

/**
 * @swagger
 * /api/v1/borrow-records/{id}/return:
 *   post:
 *     summary: Return copies from a borrow record
 *     tags: [Borrow Records]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [details]
 *             properties:
 *               details:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required: [copyId, conditionStatus]
 *                   properties:
 *                     copyId:
 *                       type: string
 *                       format: uuid
 *                     conditionStatus:
 *                       type: string
 *                       enum: [GOOD, DAMAGED, LOST]
 *                     damageFineAmount:
 *                       type: number
 *                     lostFineAmount:
 *                       type: number
 *     responses:
 *       200:
 *         description: Borrow record returned
 *       404:
 *         description: Borrow record or copy not found
 *       409:
 *         description: Copy already returned
 */
borrowRecordsRouter.post(
  '/:id/return',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  validate(returnBorrowSchema),
  borrowController.returnBorrow,
);

/**
 * @swagger
 * /api/v1/borrow-records/{id}/renew:
 *   post:
 *     summary: Renew a borrowed copy
 *     tags: [Borrow Records]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Route parameter is retained for API compatibility; detailId identifies the copy.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [detailId]
 *             properties:
 *               detailId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       200:
 *         description: Borrow detail renewed
 *       403:
 *         description: Borrow detail does not belong to requester
 *       409:
 *         description: Copy already returned
 *       422:
 *         description: Renewal limit reached, overdue, or reservation exists
 */
borrowRecordsRouter.post(
  '/:id/renew',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER'),
  validate(renewSchema),
  borrowController.renewBorrow,
);

/**
 * @swagger
 * /api/v1/borrow-records:
 *   get:
 *     summary: List borrow records (LIBRARIAN or MANAGER)
 *     tags: [Borrow Records]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: borrowerId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: librarianId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [BORROWED, RETURNED, OVERDUE, LOST]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *     responses:
 *       200:
 *         description: Paginated borrow records
 */
borrowRecordsRouter.get(
  '/',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  borrowController.getAll,
);

/**
 * @swagger
 * /api/v1/borrow-records/me:
 *   get:
 *     summary: Get the authenticated user's borrow records
 *     tags: [Borrow Records]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [BORROWED, RETURNED, OVERDUE, LOST]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *     responses:
 *       200:
 *         description: Paginated borrow records belonging to the authenticated user
 */
borrowRecordsRouter.get(
  '/me',
  authMiddleware,
  requireRole('STUDENT', 'LECTURER'),
  borrowController.getMyBorrows,
);

/**
 * @swagger
 * /api/v1/borrow-records/overdue:
 *   get:
 *     summary: List overdue borrow details
 *     tags: [Borrow Records]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Overdue borrow details with computed daysOverdue
 */
borrowRecordsRouter.get(
  '/overdue',
  authMiddleware,
  requireRole('LIBRARIAN', 'MANAGER'),
  borrowController.getOverdue,
);

