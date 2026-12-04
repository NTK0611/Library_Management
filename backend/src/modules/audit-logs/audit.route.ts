import { Router } from 'express';
import { ROLES } from '../../common/constants/role.constant';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import * as controller from './audit.controller';

export const auditLogsRouter = Router();

auditLogsRouter.use(authMiddleware, requireRole(ROLES.MANAGER));
auditLogsRouter.get('/', controller.listAuditLogs);
