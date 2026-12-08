import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import * as fineService from './fine.service';
import { fineListSchema } from './fine.validation';

function currentUser(req: Request): NonNullable<Request['user']> {
  if (!req.user) {
    throw new AppError(401, ErrorCode.UNAUTHORIZED, 'Authentication is required');
  }
  return req.user;
}

function routeId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] ?? '' : id;
}

function parseQuery<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError(
      400,
      ErrorCode.VALIDATION_ERROR,
      result.error.issues.map((issue) => issue.message).join(', '),
    );
  }
  return result.data;
}

export async function getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = currentUser(req);
    const parsedQuery = parseQuery(fineListSchema, req.query);

    const result = await fineService.getAll(
      {
        ...parsedQuery,
        isPaid: parsedQuery.isPaid === undefined ? undefined : parsedQuery.isPaid === 'true',
      },
      user.id,
      user.role,
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getMyFines(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = currentUser(req).id;
    const parsedQuery = parseQuery(fineListSchema.pick({ page: true, limit: true }), req.query);
    const result = await fineService.getMyFines(memberId, parsedQuery);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function payFine(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const librarianId = currentUser(req).id;
    const result = await fineService.payFine(librarianId, routeId(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

