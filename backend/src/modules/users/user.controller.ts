import { NextFunction, Request, Response } from 'express';
import { parseQuery } from '../../utils/query.util';
import { UserService } from './user.service';
import { userListQuerySchema } from './user.validation';

export const listUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = parseQuery(userListQuerySchema, req.query);
    const data = await UserService.list(query);
    res.json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};

export const searchBorrowers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const keyword = typeof req.query.keyword === 'string' ? req.query.keyword : '';
    const items = await UserService.searchBorrowers(keyword);
    res.json({ success: true, items });
  } catch (error) {
    next(error);
  }
};

export const getUserById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await UserService.getProfile(String(req.params.id));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await UserService.create(req.body, req.user!.id, req.ip);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getMyProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await UserService.getProfile(req.user!.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateMyProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await UserService.updateProfile(req.user!.id, req.body, req.ip);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateUserStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await UserService.updateStatus(
      String(req.params.id),
      req.body.status,
      req.user!.id,
      req.ip,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await UserService.updateRole(
      String(req.params.id),
      req.body.role,
      req.user!.id,
      req.ip,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await UserService.remove(String(req.params.id), req.user!.id, req.ip);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
