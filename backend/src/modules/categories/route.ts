import { Router } from 'express';
import { ROLES } from '../../common/constants/role.constant';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as controller from './category.controller';
import { createCategorySchema, updateCategorySchema } from './category.validation';

export const categoriesRouter = Router();

categoriesRouter.use(authMiddleware);
categoriesRouter.get('/', controller.listCategories);
categoriesRouter.get('/:id', controller.getCategory);
categoriesRouter.post('/', requireRole(ROLES.MANAGER), validate(createCategorySchema), controller.createCategory);
categoriesRouter.put('/:id', requireRole(ROLES.MANAGER), validate(updateCategorySchema), controller.updateCategory);
categoriesRouter.delete('/:id', requireRole(ROLES.MANAGER), controller.deleteCategory);
