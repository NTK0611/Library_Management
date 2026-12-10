import { Router } from 'express';
import { ROLES } from '../../common/constants/role.constant';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as controller from './category.controller';
import { createCategorySchema, updateCategorySchema } from './category.validation';

export const categoriesRouter = Router();

categoriesRouter.get('/', controller.listCategories);
categoriesRouter.get('/:id', controller.getCategory);
categoriesRouter.post('/', authMiddleware, requireRole(ROLES.MANAGER), validate(createCategorySchema), controller.createCategory);
categoriesRouter.put('/:id', authMiddleware, requireRole(ROLES.MANAGER), validate(updateCategorySchema), controller.updateCategory);
categoriesRouter.delete('/:id', authMiddleware, requireRole(ROLES.MANAGER), controller.deleteCategory);
