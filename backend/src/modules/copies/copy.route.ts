import { Router } from 'express';
import { ROLES } from '../../common/constants/role.constant';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as controller from './copy.controller';
import { createCopySchema, updateCopySchema } from './copy.validation';

export const copiesRouter = Router();

copiesRouter.use(authMiddleware, requireRole(ROLES.LIBRARIAN, ROLES.MANAGER));
copiesRouter.get('/', controller.listCopies);
copiesRouter.get('/barcode/:code', controller.getCopyByBarcode);
copiesRouter.get('/:id', controller.getCopy);
copiesRouter.post('/', validate(createCopySchema), controller.createCopy);
copiesRouter.patch('/:id', validate(updateCopySchema), controller.updateCopy);
copiesRouter.delete('/:id', controller.deleteCopy);
