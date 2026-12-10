import { Router } from 'express';
import { ROLES } from '../../common/constants/role.constant';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { importUpload } from '../../middlewares/import-upload.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import * as controller from './import.controller';

export const importsRouter = Router();

importsRouter.use(authMiddleware, requireRole(ROLES.MANAGER));
importsRouter.get('/template', controller.downloadTemplate);
importsRouter.post('/books', importUpload.single('file'), controller.importBooks);
