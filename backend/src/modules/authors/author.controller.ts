import { NextFunction, Request, Response } from 'express';
import { parseQuery } from '../../utils/query.util';
import { AuthorService } from './author.service';
import { authorListQuerySchema } from './author.validation';

export const listAuthors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = parseQuery(authorListQuerySchema, req.query);
    const data = await AuthorService.list(query);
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
