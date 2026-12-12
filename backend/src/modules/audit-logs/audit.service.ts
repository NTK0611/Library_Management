import { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../../database/prisma.client';

export type DbClient = PrismaClient | Prisma.TransactionClient;

export type AuditListQuery = {
  userId?: string;
  action?: string;
  entityType?: string;
  from?: Date | string;
  to?: Date | string;
  page?: number;
  limit?: number;
};

export const AuditService = {
  /**
   * Records an immutable audit trail entry for a system or user action.
   * Accepts an optional Prisma transaction client so logging participates in the caller's transaction.
   */
  async log(
    userId: string | null | undefined,
    action: string,
    entityType: string,
    entityId?: string | number | null,
    tx?: DbClient,
    extra?: { details?: Prisma.InputJsonValue; ipAddress?: string },
  ) {
    const client = tx ?? prisma;
    return client.auditLog.create({
      data: {
        userId: userId ?? null,
        action,
        entityType,
        entityId: entityId !== undefined && entityId !== null ? String(entityId) : null,
        details: extra?.details,
        ipAddress: extra?.ipAddress,
      },
    });
  },

  /**
   * Returns paginated audit log entries filtered by actor, action, entity type, and date range.
   */
  async list(query: AuditListQuery) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));

    const where: Prisma.AuditLogWhereInput = {
      ...(query.userId && { userId: query.userId }),
      ...(query.action && { action: { contains: query.action, mode: 'insensitive' } }),
      ...(query.entityType && { entityType: { equals: query.entityType, mode: 'insensitive' } }),
      ...((query.from || query.to) && {
        createdAt: {
          ...(query.from && { gte: query.from instanceof Date ? query.from : new Date(query.from) }),
          ...(query.to && { lte: query.to instanceof Date ? query.to : new Date(query.to) }),
        },
      }),
    };

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, fullName: true, email: true, role: true },
          },
        },
      }),
      prisma.auditLog.count({ where }),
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
};
