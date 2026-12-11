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

// Hồ sơ cá nhân (mọi user đã đăng nhập)
usersRouter.get('/me', controller.getMyProfile);
usersRouter.put('/me', validate(updateProfileSchema), controller.updateMyProfile);

// Tra cứu người dùng (LIBRARIAN cần tìm bạn đọc khi lập phiếu mượn; MANAGER quản trị đầy đủ)
usersRouter.get('/', requireRole(ROLES.LIBRARIAN, ROLES.MANAGER), controller.listUsers);
usersRouter.get('/:id', requireRole(ROLES.LIBRARIAN, ROLES.MANAGER), controller.getUserById);

// Quản trị người dùng (chỉ MANAGER)
<<<<<<< HEAD
=======
usersRouter.get('/', requireRole(ROLES.MANAGER), controller.listUsers);
usersRouter.get('/borrowers/search', requireRole(ROLES.MANAGER, ROLES.LIBRARIAN), controller.searchBorrowers);
usersRouter.get('/:id', requireRole(ROLES.MANAGER), controller.getUserById);
>>>>>>> origin/develop
usersRouter.post('/', requireRole(ROLES.MANAGER), validate(createUserSchema), controller.createUser);
usersRouter.patch('/:id/status', requireRole(ROLES.MANAGER), validate(updateUserStatusSchema), controller.updateUserStatus);
usersRouter.patch('/:id/role', requireRole(ROLES.MANAGER), validate(updateUserRoleSchema), controller.updateUserRole);
usersRouter.delete('/:id', requireRole(ROLES.MANAGER), controller.deleteUser);
