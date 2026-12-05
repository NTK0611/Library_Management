import { Router } from 'express';
import { ROLES } from '../../common/constants/role.constant';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as controller from './author.controller';
import { createAuthorSchema, updateAuthorSchema } from './author.validation';

export const authorsRouter = Router();

authorsRouter.use(authMiddleware);
authorsRouter.get('/', controller.listAuthors);
authorsRouter.get('/:id', controller.getAuthor);
authorsRouter.post('/', requireRole(ROLES.MANAGER), validate(createAuthorSchema), controller.createAuthor);
authorsRouter.put('/:id', requireRole(ROLES.MANAGER), validate(updateAuthorSchema), controller.updateAuthor);
authorsRouter.delete('/:id', requireRole(ROLES.MANAGER), controller.deleteAuthor);
