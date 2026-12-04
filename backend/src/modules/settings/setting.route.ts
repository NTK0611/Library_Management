import { Router } from 'express';
import { ROLES } from '../../common/constants/role.constant';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as controller from './setting.controller';
import { updateSettingSchema } from './setting.validation';

export const settingsRouter = Router();

settingsRouter.use(authMiddleware, requireRole(ROLES.MANAGER));
settingsRouter.get('/', controller.listSettings);
settingsRouter.get('/:key', controller.getSettingByKey);
settingsRouter.put('/:key', validate(updateSettingSchema), controller.updateSetting);
