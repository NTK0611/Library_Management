import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { optionalPositiveInt, optionalQueryDate, parseQuery } from '../../utils/query.util';
import { ReportService } from './report.service';

const topBooksQuerySchema = z
  .object({
    limit: optionalPositiveInt(50),
    from: optionalQueryDate('start'),
    to: optionalQueryDate('end'),
  })
  .refine((data) => !data.from || !data.to || data.from <= data.to, {
    message: 'from date must be on or before to date',
    path: ['from'],
  });

export const getSummaryReport = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await ReportService.getSummary();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getTopBooksReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = parseQuery(topBooksQuerySchema, req.query);
    const data = await ReportService.getTopBooks(query);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
