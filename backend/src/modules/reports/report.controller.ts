import { NextFunction, Request, Response } from 'express';
import { ReportService } from './report.service';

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
    const data = await ReportService.getTopBooks({
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      from: req.query.from ? String(req.query.from) : undefined,
      to: req.query.to ? String(req.query.to) : undefined,
    });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
