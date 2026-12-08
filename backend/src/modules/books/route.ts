import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { uploadSingle } from '../../middlewares/upload.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as bookController from './book.controller';
import { createBookSchema, updateBookSchema } from './book.validation';

export const booksRouter = Router();

/**
 * @swagger
 * /api/v1/books:
 *   get:
 *     summary: Get all books with filters and pagination
 *     tags: [Books]
 *     parameters:
 *       - in: query
 *         name: keyword
 *         schema:
 *           type: string
 *         description: Search by title or ISBN
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: authorId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: publishYear
 *         schema:
 *           type: integer
 *       - in: query
 *         name: availableOnly
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [title, publishYear, createdAt]
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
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
 *         description: Paginated list of books with totalCopies and availableCopies
 */
booksRouter.get('/', bookController.getAll);

/**
 * @swagger
 * /api/v1/books/{id}:
 *   get:
 *     summary: Get book detail by ID
 *     tags: [Books]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Book detail with authors, categories, copies count
 *       404:
 *         description: Book not found
 */
booksRouter.get('/:id', bookController.getById);

/**
 * @swagger
 * /api/v1/books:
 *   post:
 *     summary: Create a new book (MANAGER only)
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [isbn, title, categoryIds, authorIds]
 *             properties:
 *               isbn:
 *                 type: string
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               publisher:
 *                 type: string
 *               publishYear:
 *                 type: integer
 *               language:
 *                 type: string
 *               pages:
 *                 type: integer
 *               categoryIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: uuid
 *               authorIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: uuid
 *     responses:
 *       201:
 *         description: Book created successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 *       409:
 *         description: ISBN already exists
 */
booksRouter.post('/', authMiddleware, requireRole('MANAGER'), validate(createBookSchema), bookController.create);

/**
 * @swagger
 * /api/v1/books/{id}:
 *   put:
 *     summary: Update a book (MANAGER only)
 *     tags: [Books]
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
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               categoryIds:
 *                 type: array
 *                 items:
 *                   type: string
 *               authorIds:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Book updated
 *       404:
 *         description: Book not found
 */
booksRouter.put('/:id', authMiddleware, requireRole('MANAGER'), validate(updateBookSchema), bookController.update);

/**
 * @swagger
 * /api/v1/books/{id}:
 *   delete:
 *     summary: Soft delete a book (MANAGER only)
 *     tags: [Books]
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
 *         description: Book deleted successfully
 *       409:
 *         description: Cannot delete book with active borrows
 */
booksRouter.delete('/:id', authMiddleware, requireRole('MANAGER'), bookController.deleteBook);

/**
 * @swagger
 * /api/v1/books/{id}/cover:
 *   post:
 *     summary: Upload book cover image (MANAGER only)
 *     tags: [Books]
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               cover:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Returns coverImageUrl
 *       400:
 *         description: Invalid file type or size exceeds 2MB
 */
booksRouter.post(
  '/:id/cover',
  authMiddleware,
  requireRole('MANAGER'),
  uploadSingle,
  bookController.coverUpload,
);
