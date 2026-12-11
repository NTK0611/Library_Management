import { NextFunction, Request, Response } from 'express';
import { parseQuery } from '../../utils/query.util';
import { CopyService } from './copy.service';
import { copyListQuerySchema } from './copy.validation';

export const listCopies = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = parseQuery(copyListQuerySchema, req.query);
    const data = await CopyService.list(query);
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
