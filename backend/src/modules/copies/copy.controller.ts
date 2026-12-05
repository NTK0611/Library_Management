import { AvailabilityStatus, ConditionStatus } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { CopyService } from './copy.service';

export const listCopies = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await CopyService.list({
      bookId: req.query.bookId ? String(req.query.bookId) : undefined,
      availabilityStatus: req.query.availabilityStatus
        ? (String(req.query.availabilityStatus) as AvailabilityStatus)
        : undefined,
      conditionStatus: req.query.conditionStatus
        ? (String(req.query.conditionStatus) as ConditionStatus)
        : undefined,
      keyword: req.query.keyword ? String(req.query.keyword) : undefined,
      includeDeleted: req.query.includeDeleted === 'true',
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    });
    res.json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};

export const getCopy = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await CopyService.getById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getCopyByBarcode = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await CopyService.findByBarcode(String(req.params.code));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createCopy = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await CopyService.create(req.body, req.user!.id, req.ip);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateCopy = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await CopyService.update(String(req.params.id), req.body, req.user!.id, req.ip);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const deleteCopy = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await CopyService.remove(String(req.params.id), req.user!.id, req.ip);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
