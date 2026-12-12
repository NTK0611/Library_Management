import { Prisma } from '@prisma/client';
import { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { AppError } from '../common/errors/app-error';
import { ErrorCode } from '../common/errors/error-code';
import { env } from '../config/env.config';

/**
 * Global Express error handler translating AppError, malformed JSON, Multer, and Prisma errors
 * into structured JSON responses while hiding stack/internal details in production.
 */
export const errorMiddleware: ErrorRequestHandler = (error, req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ message: error.message, errorCode: error.errorCode });
    return;
  }

  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ message: 'Invalid JSON request body', errorCode: ErrorCode.VALIDATION_ERROR });
    return;
  }

  if (error instanceof multer.MulterError) {
    res.status(400).json({ message: error.message, errorCode: ErrorCode.VALIDATION_ERROR });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      res.status(409).json({ message: 'Resource already exists', errorCode: ErrorCode.CONFLICT });
      return;
    }
    if (error.code === 'P2003') {
      res.status(400).json({ message: 'Invalid reference identifier', errorCode: ErrorCode.VALIDATION_ERROR });
      return;
    }
    if (error.code === 'P2025') {
      res.status(404).json({ message: 'Resource not found', errorCode: ErrorCode.NOT_FOUND });
      return;
    }
  }

  console.error(
    `[${new Date().toISOString()}] ERROR ${req.method} ${req.originalUrl} (user=${req.user?.id ?? 'anonymous'}):`,
    error,
  );
  const message =
    env.nodeEnv === 'development' && error instanceof Error
      ? error.message
      : 'Internal server error';
  res.status(500).json({ message, errorCode: ErrorCode.INTERNAL_ERROR });
};

