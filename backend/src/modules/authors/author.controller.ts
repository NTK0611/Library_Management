import { NextFunction, Request, Response } from 'express';
import { AuthorService } from './author.service';

export const listAuthors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await AuthorService.list({
      keyword: req.query.keyword ? String(req.query.keyword) : undefined,
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    });
    res.json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};

export const getAuthor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await AuthorService.getById(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createAuthor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await AuthorService.create(req.body, req.user!.id, req.ip);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateAuthor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await AuthorService.update(String(req.params.id), req.body, req.user!.id, req.ip);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const deleteAuthor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await AuthorService.remove(String(req.params.id), req.user!.id, req.ip);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
