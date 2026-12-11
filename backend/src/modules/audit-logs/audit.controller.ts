import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  optionalPositiveInt,
  optionalQueryDate,
  optionalQueryString,
  parseQuery,
} from '../../utils/query.util';
import { AuditService } from './audit.service';

const auditListQuerySchema = z
  .object({
    userId: optionalQueryString,
    action: optionalQueryString,
    entityType: optionalQueryString,
    from: optionalQueryDate('start'),
    to: optionalQueryDate('end'),
    page: optionalPositiveInt(),
    limit: optionalPositiveInt(100),
  })
  .refine((data) => !data.from || !data.to || data.from <= data.to, {
    message: 'from date must be on or before to date',
    path: ['from'],
  });

export const listAuditLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = parseQuery(auditListQuerySchema, req.query);
    const data = await AuditService.list(query);
    res.json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};
