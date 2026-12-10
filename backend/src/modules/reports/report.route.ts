import { Router } from 'express';
import { ROLES } from '../../common/constants/role.constant';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import * as controller from './report.controller';

export const reportsRouter = Router();

reportsRouter.use(authMiddleware, requireRole(ROLES.MANAGER));
reportsRouter.get('/summary', controller.getSummaryReport);
reportsRouter.get('/top-books', controller.getTopBooksReport);
