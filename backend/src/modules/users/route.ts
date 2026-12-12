import { Router } from 'express';
import { ROLES } from '../../common/constants/role.constant';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as controller from './user.controller';
import {
  createUserSchema,
  updateProfileSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from './user.validation';

export const usersRouter = Router();

usersRouter.use(authMiddleware);

// Self-service profile endpoints (any authenticated user)
usersRouter.get('/me', controller.getMyProfile);
usersRouter.put('/me', validate(updateProfileSchema), controller.updateMyProfile);

// User lookup endpoints (LIBRARIAN searches borrowers when creating loans; MANAGER has full access)
usersRouter.get('/', requireRole(ROLES.LIBRARIAN, ROLES.MANAGER), controller.listUsers);
usersRouter.get('/borrowers/search', requireRole(ROLES.LIBRARIAN, ROLES.MANAGER), controller.searchBorrowers);
usersRouter.get('/:id', requireRole(ROLES.LIBRARIAN, ROLES.MANAGER), controller.getUserById);

// Administrative user management endpoints (MANAGER only)
usersRouter.post('/', requireRole(ROLES.MANAGER), validate(createUserSchema), controller.createUser);
usersRouter.patch('/:id/status', requireRole(ROLES.MANAGER), validate(updateUserStatusSchema), controller.updateUserStatus);
usersRouter.patch('/:id/role', requireRole(ROLES.MANAGER), validate(updateUserRoleSchema), controller.updateUserRole);
usersRouter.delete('/:id', requireRole(ROLES.MANAGER), controller.deleteUser);
