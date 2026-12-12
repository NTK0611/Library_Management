import { Prisma } from '@prisma/client';
import { prisma } from '../../database/prisma.client';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { AuditService } from '../audit-logs/audit.service';
import { FineListQuery } from './fine.dto';

const fineInclude = {
  borrowDetail: {
    include: {
      copy: { include: { book: { select: { id: true, title: true, isbn: true } } } },
    },
  },
  user: { select: { id: true, fullName: true, email: true } },
  collectedBy: { select: { id: true, fullName: true, email: true } },
} satisfies Prisma.FineInclude;

/**
 * Lists paginated fines, automatically scoping results to the caller for reader roles.
 */
export async function getAll(
  query: FineListQuery,
  requesterId: string,
  requesterRole: string,
) {
  const isMember = requesterRole === 'STUDENT' || requesterRole === 'LECTURER';
  const userId = isMember ? requesterId : query.userId;
  const where: Prisma.FineWhereInput = {
    ...(userId && { userId }),
    ...(query.isPaid !== undefined && { isPaid: query.isPaid }),
    ...(query.reason && { reason: query.reason }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.fine.findMany({
      where,
      include: fineInclude,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.fine.count({ where }),
  ]);
  return { items, total, page: query.page, limit: query.limit };
}

/**
 * Lists paginated fines belonging to the authenticated reader.
 */
export async function getMyFines(memberId: string, query: Pick<FineListQuery, 'page' | 'limit'>) {
  return getAll(
    { ...query, userId: memberId },
    memberId,
    'STUDENT',
  );
}

/**
 * Marks an unpaid fine as paid inside a transaction and records a `PAY_FINE` audit entry.
 */
export async function payFine(librarianId: string, fineId: string) {
  return prisma.$transaction(async (tx) => {
    const fine = await tx.fine.findUnique({
      where: { id: fineId },
      include: { user: { select: { id: true, fullName: true } } },
    });
    if (!fine) {
      throw new AppError(404, ErrorCode.FINE_NOT_FOUND, 'Fine not found');
    }
    if (fine.isPaid) {
      throw new AppError(409, ErrorCode.FINE_ALREADY_PAID, 'Fine has already been paid');
    }

    const updatedFine = await tx.fine.update({
      where: { id: fineId },
      data: {
        isPaid: true,
        paidAt: new Date(),
        collectedById: librarianId,
      },
      include: fineInclude,
    });

    await AuditService.log(librarianId, 'PAY_FINE', 'FINE', fineId, tx, {
      details: { userId: fine.userId, amount: fine.amount.toNumber() },
    });
    return updatedFine;
  });
}

