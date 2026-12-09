import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { ImportService } from './import.service';

export const downloadTemplate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const format = req.query.format === 'csv' ? 'csv' : 'xlsx';
    const file = await ImportService.generateTemplate(format);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
  } catch (error) {
    next(error);
  }
};

export const importBooks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Please upload a CSV or Excel file in field "file"');
    }
    const dryRun = req.query.dryRun === 'true';
    const result = await ImportService.importBooks(req.file, {
      dryRun,
      actorUserId: req.user!.id,
      ipAddress: req.ip,
    });

    if (!dryRun && 'imported' in result && !result.imported) {
      res.status(400).json({ success: false, ...result });
      return;
    }

    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};
