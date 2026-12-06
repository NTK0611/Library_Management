import { NextFunction, Request, Response } from 'express';
import { CategoryService } from './category.service';

export const listCategories = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const keyword = req.query.keyword ? String(req.query.keyword) : undefined;
    const data = await CategoryService.list(keyword);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await CategoryService.getById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await CategoryService.create(req.body, req.user!.id, req.ip);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await CategoryService.update(String(req.params.id), req.body, req.user!.id, req.ip);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await CategoryService.remove(String(req.params.id), req.user!.id, req.ip);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
