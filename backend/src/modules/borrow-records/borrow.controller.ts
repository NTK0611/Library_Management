import { BorrowDetailStatus } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import * as borrowService from './borrow.service';

function routeId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] ?? '' : id;
}

function currentUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError(401, ErrorCode.UNAUTHORIZED, 'Authentication is required');
  }
  return req.user.id;
}

function queryString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function positiveInteger(value: unknown, fallback: number): number {
  if (typeof value !== 'string') return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function queryStatus(value: unknown): BorrowDetailStatus | undefined {
  if (typeof value !== 'string') return undefined;
  return Object.values(BorrowDetailStatus).find((status) => status === value);
}

export async function createBorrow(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const record = await borrowService.createBorrow(currentUserId(req), req.body);
    res.status(201).json(record);
  } catch (error) {
    next(error);
  }
}

export async function returnBorrow(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const record = await borrowService.returnBorrow(currentUserId(req), routeId(req), req.body);
    res.json(record);
  } catch (error) {
    next(error);
  }
}

export async function renewBorrow(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const detail = await borrowService.renewBorrow(currentUserId(req), req.body.detailId);
    res.json(detail);
  } catch (error) {
    next(error);
  }
}

export async function getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await borrowService.getAll({
      borrowerId: queryString(req.query.borrowerId),
      librarianId: queryString(req.query.librarianId),
      status: queryStatus(req.query.status),
      page: positiveInteger(req.query.page, 1),
      limit: positiveInteger(req.query.limit, 12),
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getMyBorrows(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await borrowService.getMyBorrows(currentUserId(req), {
      status: queryStatus(req.query.status),
      page: positiveInteger(req.query.page, 1),
      limit: positiveInteger(req.query.limit, 12),
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getOverdue(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json(await borrowService.getOverdue());
  } catch (error) {
    next(error);
  }
}

