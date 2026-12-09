import { NextFunction, Request, Response } from 'express';
import { AuditService } from './audit.service';

export const listAuditLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await AuditService.list({
      userId: req.query.userId ? String(req.query.userId) : undefined,
      action: req.query.action ? String(req.query.action) : undefined,
      entityType: req.query.entityType ? String(req.query.entityType) : undefined,
      from: req.query.from ? String(req.query.from) : undefined,
      to: req.query.to ? String(req.query.to) : undefined,
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    });
    res.json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};
