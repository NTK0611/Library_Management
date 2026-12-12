import { Prisma } from '@prisma/client';
import { prisma } from '../../database/prisma.client';

export const findByEmail = (email: string) =>
  prisma.user.findFirst({
    where: {
      email: { equals: email.trim(), mode: 'insensitive' },
      isDeleted: false,
    },
  });

export const findById = (id: string) =>
  prisma.user.findFirst({
    where: { id, isDeleted: false },
  });

export const createUser = (data: Prisma.UserCreateInput) => prisma.user.create({ data });

