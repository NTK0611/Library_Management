import { NextFunction, Request, Response } from 'express';
import { SettingService } from './setting.service';

export const listSettings = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await SettingService.listAll();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getSettingByKey = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = String(req.params.key);
    const data = await SettingService.getByKey(key);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateSetting = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = String(req.params.key);
    const data = await SettingService.updateByKey(key, req.body, req.user!.id, req.ip);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
