import { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../../database/prisma.client';
import { Role } from '../../common/constants/role.constant';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { AuditService } from '../audit-logs/audit.service';

export type DbClient = PrismaClient | Prisma.TransactionClient;

export const SETTING_KEYS = {
  STUDENT_MAX_BOOKS: 'STUDENT_MAX_BOOKS',
  STUDENT_LOAN_DAYS: 'STUDENT_LOAN_DAYS',
  STUDENT_MAX_RENEWALS: 'STUDENT_MAX_RENEWALS',
  LECTURER_MAX_BOOKS: 'LECTURER_MAX_BOOKS',
  LECTURER_LOAN_DAYS: 'LECTURER_LOAN_DAYS',
  LECTURER_MAX_RENEWALS: 'LECTURER_MAX_RENEWALS',
  FINE_PER_DAY: 'FINE_PER_DAY',
  RESERVE_HOLD_DAYS: 'RESERVE_HOLD_DAYS',
  REMIND_BEFORE_DAYS: 'REMIND_BEFORE_DAYS',
} as const;

export const SettingService = {
  /**
   * Chữ ký chuẩn dùng chung giữa Sỹ & Kiệt:
   * SettingService.getNumber(key, tx)
   */
  async getNumber(key: string, tx?: DbClient): Promise<number> {
    const client = tx ?? prisma;
    const record = await client.librarySetting.findUnique({ where: { key } });
    if (!record) {
      throw new AppError(404, ErrorCode.NOT_FOUND, `Library setting "${key}" not found`);
    }
    const parsed = Number(record.value);
    if (Number.isNaN(parsed)) {
      throw new AppError(500, ErrorCode.INTERNAL_ERROR, `Library setting "${key}" is not a valid number`);
    }
    return parsed;
  },

  /**
   * Chữ ký chuẩn dùng chung giữa Sỹ & Kiệt:
   * SettingService.getForRole(role, name, tx)
   * Ví dụ: SettingService.getForRole('STUDENT', 'MAX_BOOKS', tx) -> STUDENT_MAX_BOOKS
   */
  async getForRole(
    role: Role | string,
    name: 'MAX_BOOKS' | 'LOAN_DAYS' | 'MAX_RENEWALS' | string,
    tx?: DbClient,
  ): Promise<number> {
    const normalizedRole = role === 'LECTURER' ? 'LECTURER' : 'STUDENT';
    const key = `${normalizedRole}_${name}`;
    return SettingService.getNumber(key, tx);
  },

  async listAll() {
    return prisma.librarySetting.findMany({
      orderBy: { key: 'asc' },
      include: {
        updatedBy: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  },

  async getByKey(key: string) {
    const setting = await prisma.librarySetting.findUnique({
      where: { key },
      include: {
        updatedBy: { select: { id: true, fullName: true, email: true } },
      },
    });
    if (!setting) {
      throw new AppError(404, ErrorCode.NOT_FOUND, `Library setting "${key}" not found`);
    }
    return setting;
  },

  async updateByKey(
    key: string,
    data: { value: string | number | boolean; description?: string },
    actorUserId: string,
    ipAddress?: string,
  ) {
    const existing = await prisma.librarySetting.findUnique({ where: { key } });
    if (!existing) {
      throw new AppError(404, ErrorCode.NOT_FOUND, `Library setting "${key}" not found`);
    }

    const stringValue = String(data.value).trim();
    if (existing.valueType === 'NUMBER') {
      const num = Number(stringValue);
      if (Number.isNaN(num) || num < 0) {
        throw new AppError(400, ErrorCode.VALIDATION_ERROR, `Setting "${key}" must be a non-negative number`);
      }
    } else if (existing.valueType === 'BOOLEAN') {
      if (stringValue !== 'true' && stringValue !== 'false') {
        throw new AppError(400, ErrorCode.VALIDATION_ERROR, `Setting "${key}" must be "true" or "false"`);
      }
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.librarySetting.update({
        where: { key },
        data: {
          value: stringValue,
          ...(data.description !== undefined && { description: data.description }),
          updatedById: actorUserId,
        },
      });

      await AuditService.log(actorUserId, 'UPDATE_SETTING', 'LIBRARY_SETTING', key, tx, {
        details: { previousValue: existing.value, newValue: stringValue },
        ipAddress,
      });

      return updated;
    });
  },
};
