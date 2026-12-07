import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import * as reservationService from './reservation.service';
import { reservationListSchema } from './reservation.validation';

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

export async function createReservation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await reservationService.createReservation(currentUser(req).id, req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function cancelReservation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = currentUser(req);
    const result = await reservationService.cancelReservation(user.id, routeId(req), user.role);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsedQuery = parseQuery(reservationListSchema, req.query);
    const result = await reservationService.getAll(parsedQuery);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getMyReservations(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = currentUser(req).id;
    const parsedQuery = parseQuery(
      reservationListSchema.pick({ page: true, limit: true }),
      req.query,
    );
    const result = await reservationService.getMyReservations(memberId, parsedQuery);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

