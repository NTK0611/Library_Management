import bcrypt from 'bcryptjs';
import { Prisma, ReservationStatus, Role, UserStatus } from '@prisma/client';
import { prisma } from '../../database/prisma.client';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { AuditService } from '../audit-logs/audit.service';

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  studentOrStaffCode: true,
  address: true,
  avatarUrl: true,
  role: true,
  status: true,
  isDeleted: true,
  deletedAt: true,
  deletedById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type UserListQuery = {
  role?: Role;
  status?: UserStatus;
  keyword?: string;
  includeDeleted?: boolean;
  page?: number;
  limit?: number;
};

export const UserService = {
  async list(query: UserListQuery) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));

    const where: Prisma.UserWhereInput = {
      ...(!query.includeDeleted && { isDeleted: false }),
      ...(query.role && { role: query.role }),
      ...(query.status && { status: query.status }),
      ...(query.keyword && {
        OR: [
          { fullName: { contains: query.keyword, mode: 'insensitive' } },
          { email: { contains: query.keyword, mode: 'insensitive' } },
          { phone: { contains: query.keyword, mode: 'insensitive' } },
          { studentOrStaffCode: { contains: query.keyword, mode: 'insensitive' } },
        ],
      }),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: USER_PUBLIC_SELECT,
      }),
      prisma.user.count({ where }),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Searches active STUDENT/LECTURER accounts by name, email, or code (capped at 10 results)
   * for the librarian borrow-slip autocomplete field.
   */
  async searchBorrowers(keyword: string) {
    const normalizedKeyword = keyword.trim().slice(0, 100);
    if (normalizedKeyword.length < 2) return [];

    return prisma.user.findMany({
      where: {
        isDeleted: false,
        status: UserStatus.ACTIVE,
        role: { in: [Role.STUDENT, Role.LECTURER] },
        OR: [
          { fullName: { contains: normalizedKeyword, mode: 'insensitive' } },
          { email: { contains: normalizedKeyword, mode: 'insensitive' } },
          { studentOrStaffCode: { contains: normalizedKeyword, mode: 'insensitive' } },
        ],
      },
      take: 10,
      orderBy: { fullName: 'asc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        studentOrStaffCode: true,
      },
    });
  },

  async create(
    dto: {
      email: string;
      password: string;
      fullName: string;
      phone?: string;
      studentOrStaffCode?: string;
      address?: string;
      role: Role;
    },
    actorUserId: string,
    ipAddress?: string,
  ) {
    const conflict = await prisma.user.findFirst({
      where: {
        isDeleted: false,
        OR: [
          { email: { equals: dto.email.trim(), mode: 'insensitive' } },
          ...(dto.studentOrStaffCode ? [{ studentOrStaffCode: dto.studentOrStaffCode }] : []),
        ],
      },
    });
    if (conflict) {
      throw new AppError(409, ErrorCode.CONFLICT, 'Email or student/staff code is already in use');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    return prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: dto.email.toLowerCase(),
          password: passwordHash,
          fullName: dto.fullName,
          phone: dto.phone,
          studentOrStaffCode: dto.studentOrStaffCode,
          address: dto.address,
          role: dto.role,
          status: UserStatus.ACTIVE,
        },
        select: USER_PUBLIC_SELECT,
      });

      await AuditService.log(actorUserId, 'CREATE_USER', 'USER', created.id, tx, {
        details: { email: created.email, role: created.role },
        ipAddress,
      });

      return created;
    });
  },

  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: USER_PUBLIC_SELECT,
    });
    if (!user || user.isDeleted) throw new AppError(404, ErrorCode.NOT_FOUND, 'User not found');
    return user;
  },

  async updateProfile(
    userId: string,
    dto: {
      fullName?: string;
      phone?: string | null;
      address?: string | null;
      avatarUrl?: string | null;
      currentPassword?: string;
      newPassword?: string;
    },
    ipAddress?: string,
  ) {
    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing || existing.isDeleted) throw new AppError(404, ErrorCode.NOT_FOUND, 'User not found');

    let nextPasswordHash: string | undefined;
    if (dto.newPassword) {
      const matches = await bcrypt.compare(dto.currentPassword ?? '', existing.password);
      if (!matches) {
        throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Current password is incorrect');
      }
      nextPasswordHash = await bcrypt.hash(dto.newPassword, 12);
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          ...(dto.fullName !== undefined && { fullName: dto.fullName }),
          ...(dto.phone !== undefined && { phone: dto.phone }),
          ...(dto.address !== undefined && { address: dto.address }),
          ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
          ...(nextPasswordHash && { password: nextPasswordHash }),
        },
        select: USER_PUBLIC_SELECT,
      });

      await AuditService.log(userId, nextPasswordHash ? 'CHANGE_PASSWORD' : 'UPDATE_PROFILE', 'USER', userId, tx, {
        details: { passwordChanged: Boolean(nextPasswordHash) },
        ipAddress,
      });

      return updated;
    });
  },

  async updateStatus(
    targetUserId: string,
    status: UserStatus,
    actorUserId: string,
    ipAddress?: string,
  ) {
    if (targetUserId === actorUserId && status === UserStatus.LOCKED) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'You cannot lock your own account');
    }

    const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!existing || existing.isDeleted) throw new AppError(404, ErrorCode.NOT_FOUND, 'User not found');

    return prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: { status },
        select: USER_PUBLIC_SELECT,
      });

      await AuditService.log(
        actorUserId,
        status === UserStatus.LOCKED ? 'LOCK_USER' : 'UNLOCK_USER',
        'USER',
        targetUserId,
        tx,
        {
          details: { previousStatus: existing.status, newStatus: status },
          ipAddress,
        },
      );

      return updated;
    });
  },

  /**
   * Updates a user's RBAC role while preventing a manager from demoting their own account.
   */
  async updateRole(
    targetUserId: string,
    role: Role,
    actorUserId: string,
    ipAddress?: string,
  ) {
    if (targetUserId === actorUserId && role !== Role.MANAGER) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'You cannot remove your own MANAGER role');
    }

    const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!existing || existing.isDeleted) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'User not found');
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: { role },
        select: USER_PUBLIC_SELECT,
      });

      await AuditService.log(actorUserId, 'CHANGE_USER_ROLE', 'USER', targetUserId, tx, {
        details: { previousRole: existing.role, newRole: role },
        ipAddress,
      });

      return updated;
    });
  },

  /**
   * Soft-deletes and locks a user account after confirming they have no unreturned borrows,
   * unpaid fines, or active reservations.
   */
  async remove(targetUserId: string, actorUserId: string, ipAddress?: string) {
    if (targetUserId === actorUserId) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'You cannot delete your own account');
    }

    const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!existing || existing.isDeleted) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'User not found');
    }

    const [activeBorrows, unpaidFines, activeReservations] = await Promise.all([
      prisma.borrowDetail.count({
        where: { borrowRecord: { borrowerId: targetUserId }, returnDate: null },
      }),
      prisma.fine.count({
        where: { userId: targetUserId, isPaid: false },
      }),
      prisma.reservation.count({
        where: {
          userId: targetUserId,
          status: { in: [ReservationStatus.PENDING, ReservationStatus.READY] },
        },
      }),
    ]);

    if (activeBorrows > 0) {
      throw new AppError(409, ErrorCode.CONFLICT, 'Cannot delete user with active unreturned borrows');
    }
    if (unpaidFines > 0) {
      throw new AppError(409, ErrorCode.CONFLICT, 'Cannot delete user with unpaid fines');
    }
    if (activeReservations > 0) {
      throw new AppError(409, ErrorCode.CONFLICT, 'Cannot delete user with active reservations');
    }

    return prisma.$transaction(async (tx) => {
      const softDeleted = await tx.user.update({
        where: { id: targetUserId },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedById: actorUserId,
          status: UserStatus.LOCKED,
        },
      });

      await AuditService.log(actorUserId, 'SOFT_DELETE_USER', 'USER', targetUserId, tx, {
        details: { email: existing.email, role: existing.role },
        ipAddress,
      });

      return { id: softDeleted.id, email: softDeleted.email, softDeleted: true };
    });
  },
};
