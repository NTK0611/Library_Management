import { NextFunction, Request, Response } from 'express';
import { AppError } from '../common/errors/app-error';
import { ErrorCode } from '../common/errors/error-code';
import { verifyAccessToken, type TokenPayload } from '../config/jwt.config';
import { findById } from '../modules/auth/auth.repository';

/**
 * Verifies the Bearer JWT access token, confirms the user account is still active and not
 * soft-deleted in the database, and attaches the live user identity to `req.user`.
 */
export const authMiddleware = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) {
    next(new AppError(401, ErrorCode.UNAUTHORIZED, 'Authentication is required'));
    return;
  }

  let payload: TokenPayload;
  try {
    payload = verifyAccessToken(header.slice(7));
  } catch {
    next(new AppError(401, ErrorCode.UNAUTHORIZED, 'Invalid or expired access token'));
    return;
  }

  let user: Awaited<ReturnType<typeof findById>>;
  try {
    user = await findById(payload.id);
  } catch (error) {
    next(error);
    return;
  }

  if (!user || user.isDeleted || user.status !== 'ACTIVE') {
    next(new AppError(401, ErrorCode.UNAUTHORIZED, 'Invalid or expired access token'));
    return;
  }

  req.user = { id: user.id, email: user.email, role: user.role };
  next();
};

