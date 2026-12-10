import { z } from 'zod';
import {
  optionalPositiveInt,
  optionalQueryBoolean,
  optionalQueryEnum,
  optionalQueryString,
} from '../../utils/query.util';

export const createUserSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(100),
  fullName: z.string().trim().min(2).max(150),
  phone: z.string().trim().max(20).optional(),
  studentOrStaffCode: z.string().trim().max(50).optional(),
  address: z.string().trim().max(255).optional(),
  role: z.enum(['STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER']),
});

export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(150).optional(),
    phone: z.string().trim().max(20).nullable().optional(),
    address: z.string().trim().max(255).nullable().optional(),
    avatarUrl: z.string().trim().max(500).nullable().optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: z.string().min(8).max(100).optional(),
  })
  .refine((data) => !data.newPassword || Boolean(data.currentPassword), {
    message: 'currentPassword is required when changing password',
    path: ['currentPassword'],
  });

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'LOCKED']),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER']),
});

export const userListQuerySchema = z.object({
  role: optionalQueryEnum(['STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER'] as const),
  status: optionalQueryEnum(['ACTIVE', 'LOCKED'] as const),
  keyword: optionalQueryString,
  includeDeleted: optionalQueryBoolean,
  page: optionalPositiveInt(),
  limit: optionalPositiveInt(100),
});
