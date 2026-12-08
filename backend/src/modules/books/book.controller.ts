import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import prisma from '../../config/prisma';
import * as bookService from './book.service';

function queryString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function positiveInteger(value: unknown, fallback: number): number {
  if (typeof value !== 'string') return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function routeId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] ?? '' : id;
}

export async function getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const publishYearParam = queryString(req.query.publishYear);
    const publishYear = publishYearParam ? Number.parseInt(publishYearParam, 10) : Number.NaN;
    const sortByParam = queryString(req.query.sortBy);
    const sortOrderParam = queryString(req.query.sortOrder);
    const result = await bookService.getAll({
      keyword: queryString(req.query.keyword),
      categoryId: queryString(req.query.categoryId),
      authorId: queryString(req.query.authorId),
      publishYear: Number.isNaN(publishYear) ? undefined : publishYear,
      availableOnly: req.query.availableOnly === 'true',
      language: queryString(req.query.language),
      sortBy:
        sortByParam === 'title' || sortByParam === 'publishYear' || sortByParam === 'createdAt'
          ? sortByParam
          : undefined,
      sortOrder: sortOrderParam === 'asc' || sortOrderParam === 'desc' ? sortOrderParam : undefined,
      page: positiveInteger(req.query.page, 1),
      limit: positiveInteger(req.query.limit, 12),
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const book = await bookService.getById(routeId(req));
    res.json(book);
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const book = await bookService.create(req.body);
    res.status(201).json(book);
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const book = await bookService.update(routeId(req), req.body);
    res.json(book);
  } catch (error) {
    next(error);
  }
}

export async function deleteBook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await bookService.deleteBook(routeId(req), req.user?.id);
    res.json({ message: 'Book deleted successfully' });
  } catch (error) {
    next(error);
  }
}

export async function coverUpload(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'No file uploaded');
    }
    await bookService.getById(routeId(req));
    const coverImageUrl = `/uploads/covers/${req.file.filename}`;
    await prisma.book.update({
      where: { id: routeId(req) },
      data: { coverImageUrl },
    });
    res.json({ coverImageUrl });
  } catch (error) {
    next(error);
  }
}

