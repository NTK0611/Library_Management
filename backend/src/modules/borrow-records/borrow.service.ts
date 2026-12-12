import { AvailabilityStatus, BorrowDetailStatus, ConditionStatus, Prisma } from '@prisma/client';
import { prisma } from '../../database/prisma.client';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { SettingService } from '../settings/setting.service';
import { AuditService } from '../audit-logs/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { CreateBorrowDto, ReturnBorrowDto } from './borrow.dto';

const borrowRecordInclude = {
  borrower: { select: { id: true, fullName: true, email: true, role: true } },
  librarian: { select: { id: true, fullName: true, email: true } },
  details: {
    include: {
      copy: { include: { book: { select: { id: true, title: true, isbn: true } } } },
    },
  },
} satisfies Prisma.BorrowRecordInclude;

export type BorrowListQuery = {
  borrowerId?: string;
  librarianId?: string;
  status?: BorrowDetailStatus;
  page: number;
  limit: number;
};

export type MyBorrowsQuery = {
  status?: BorrowDetailStatus;
  page: number;
  limit: number;
};

/**
 * Creates a borrow record atomically after validating borrower status, role quota,
 * unpaid fines, and copy availability (including active READY reservations).
 */
export async function createBorrow(librarianId: string, dto: CreateBorrowDto) {
  if (new Set(dto.copyIds).size !== dto.copyIds.length) {
    throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Duplicate copyIds in borrow request');
  }

  return prisma.$transaction(async (tx) => {
    const borrower = await tx.user.findUnique({ where: { id: dto.borrowerId } });
    if (!borrower || borrower.isDeleted) {
      throw new AppError(404, ErrorCode.USER_NOT_FOUND, 'Borrower not found');
    }
    if (borrower.status !== 'ACTIVE') {
      throw new AppError(403, ErrorCode.FORBIDDEN, 'User account is locked');
    }

    const maxBooks = await SettingService.getForRole(borrower.role, 'MAX_BOOKS', tx);
    const loanDays = await SettingService.getForRole(borrower.role, 'LOAN_DAYS', tx);

    // Count both BORROWED and OVERDUE unreturned copies against the borrower's quota.
    const activeBorrows = await tx.borrowDetail.count({
      where: {
        borrowRecord: { borrowerId: dto.borrowerId },
        returnDate: null,
        status: { in: [BorrowDetailStatus.BORROWED, BorrowDetailStatus.OVERDUE] },
      },
    });
    if (activeBorrows + dto.copyIds.length > maxBooks) {
      throw new AppError(
        422,
        ErrorCode.BORROW_LIMIT_EXCEEDED,
        `Borrow limit exceeded. Max allowed: ${maxBooks}`,
      );
    }

    const unpaidFines = await tx.fine.count({
      where: { userId: dto.borrowerId, isPaid: false },
    });
    if (unpaidFines > 0) {
      throw new AppError(
        422,
        ErrorCode.UNPAID_FINES,
        'User has unpaid fines. Please clear fines before borrowing.',
      );
    }

    const now = new Date();
    const reservedCopyIds: string[] = [];
    for (const copyId of dto.copyIds) {
      const copy = await tx.bookCopy.findUnique({ where: { id: copyId } });
      if (!copy || copy.isDeleted) {
        throw new AppError(404, ErrorCode.COPY_NOT_FOUND, `Copy ${copyId} not found`);
      }
      if (copy.conditionStatus !== ConditionStatus.GOOD) {
        throw new AppError(
          422,
          ErrorCode.COPY_NOT_AVAILABLE,
          `Copy ${copyId} is not in good condition`,
        );
      }
      if (copy.availabilityStatus === AvailabilityStatus.AVAILABLE) continue;

      // Allow borrowing a RESERVED copy only when it is actively held for this borrower.
      if (copy.availabilityStatus === AvailabilityStatus.RESERVED) {
        const reservation = await tx.reservation.findFirst({
          where: {
            copyId,
            userId: dto.borrowerId,
            status: 'READY',
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          },
        });
        if (!reservation) {
          throw new AppError(
            422,
            ErrorCode.COPY_NOT_AVAILABLE,
            `Copy ${copyId} is reserved for another user or reservation expired`,
          );
        }
        reservedCopyIds.push(copyId);
        continue;
      }

      throw new AppError(
        422,
        ErrorCode.COPY_NOT_AVAILABLE,
        `Copy ${copyId} is not available (status: ${copy.availabilityStatus})`,
      );
    }

    const record = await tx.borrowRecord.create({
      data: { borrowerId: dto.borrowerId, librarianId },
    });
    const dueDate = new Date(now.getTime() + loanDays * 24 * 60 * 60 * 1000);

    for (const copyId of dto.copyIds) {
      await tx.borrowDetail.create({
        data: {
          borrowRecordId: record.id,
          copyId,
          dueDate,
          status: BorrowDetailStatus.BORROWED,
        },
      });
      await tx.bookCopy.update({
        where: { id: copyId },
        data: { availabilityStatus: AvailabilityStatus.BORROWED },
      });
    }

    for (const copyId of reservedCopyIds) {
      await tx.reservation.updateMany({
        where: { copyId, userId: dto.borrowerId, status: 'READY' },
        data: { status: 'FULFILLED', fulfilledAt: now },
      });
    }

    await AuditService.log(librarianId, 'APPROVE_BORROW', 'BORROW_RECORD', record.id, tx);
    return tx.borrowRecord.findUniqueOrThrow({
      where: { id: record.id },
      include: borrowRecordInclude,
    });
  });
}

/**
 * Processes one or more book copy returns, generates overdue/damage/lost fines,
 * promotes the next FIFO reservation when a copy returns in GOOD condition,
 * and dispatches ready-for-pickup emails after the transaction commits.
 */
export async function returnBorrow(librarianId: string, recordId: string, dto: ReturnBorrowDto) {
  const uniqueCopyIds = new Set(dto.details.map((item) => item.copyId));
  if (uniqueCopyIds.size !== dto.details.length) {
    throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Duplicate copyIds in return request');
  }

  const readyNotifications: Array<Parameters<typeof NotificationService.sendReservationReady>[0]> = [];

  const updatedRecord = await prisma.$transaction(async (tx) => {
    const record = await tx.borrowRecord.findUnique({
      where: { id: recordId },
      include: {
        details: {
          include: {
            copy: { include: { book: { select: { title: true } } } },
          },
        },
      },
    });
    if (!record) {
      throw new AppError(404, ErrorCode.BORROW_NOT_FOUND, 'Borrow record not found');
    }

    const now = new Date();
    for (const item of dto.details) {
      const detail = record.details.find((entry) => entry.copyId === item.copyId);
      if (!detail) {
        throw new AppError(404, ErrorCode.NOT_FOUND, `Copy ${item.copyId} not in this borrow record`);
      }
      if (detail.returnDate !== null) {
        throw new AppError(409, ErrorCode.ALREADY_RETURNED, `Copy ${item.copyId} already returned`);
      }
      await tx.borrowDetail.update({
        where: { id: detail.id },
        data: {
          returnDate: now,
          status:
            item.conditionStatus === 'LOST'
              ? BorrowDetailStatus.LOST
              : BorrowDetailStatus.RETURNED,
          returnCondition: item.conditionStatus,
        },
      });

      if (detail.dueDate < now) {
        const finePerDay = await SettingService.getNumber('FINE_PER_DAY', tx);
        const lateDays = Math.ceil((now.getTime() - detail.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        await tx.fine.create({
          data: {
            borrowDetailId: detail.id,
            userId: record.borrowerId,
            amount: lateDays * finePerDay,
            reason: 'OVERDUE',
            description: `Late return: ${lateDays} day(s) overdue`,
          },
        });
      }

      if (item.conditionStatus === 'DAMAGED') {
        const damageFineAmount = item.damageFineAmount;
        if (damageFineAmount === undefined) {
          throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Damage fine amount required');
        }
        await tx.fine.create({
          data: {
            borrowDetailId: detail.id,
            userId: record.borrowerId,
            amount: damageFineAmount,
            reason: 'DAMAGED',
            description: 'Book returned in damaged condition',
          },
        });
      }
      if (item.conditionStatus === 'LOST') {
        const lostFineAmount = item.lostFineAmount;
        if (lostFineAmount === undefined) {
          throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Lost fine amount required');
        }
        await tx.fine.create({
          data: {
            borrowDetailId: detail.id,
            userId: record.borrowerId,
            amount: lostFineAmount,
            reason: 'LOST',
            description: 'Book reported as lost',
          },
        });
      }

      if (item.conditionStatus === 'GOOD') {
        // Assign the returned copy to the oldest active PENDING reservation (FIFO) if one exists.
        const nextReservation = await tx.reservation.findFirst({
          where: {
            bookId: detail.copy.bookId,
            status: 'PENDING',
            user: { status: 'ACTIVE', isDeleted: false },
          },
          orderBy: { createdAt: 'asc' },
          include: {
            user: { select: { id: true, email: true, fullName: true } },
          },
        });
        if (nextReservation) {
          const holdDays = await SettingService.getNumber('RESERVE_HOLD_DAYS', tx);
          const expiresAt = new Date(now.getTime() + holdDays * 24 * 60 * 60 * 1000);
          await tx.reservation.update({
            where: { id: nextReservation.id },
            data: {
              status: 'READY',
              copyId: detail.copyId,
              readyAt: now,
              expiresAt,
            },
          });
          await tx.bookCopy.update({
            where: { id: detail.copyId },
            data: { availabilityStatus: AvailabilityStatus.RESERVED },
          });
          readyNotifications.push({
            userId: nextReservation.user.id,
            email: nextReservation.user.email,
            fullName: nextReservation.user.fullName,
            reservationId: nextReservation.id,
            bookTitle: detail.copy.book.title,
            barcode: detail.copy.barcode,
            expiresAt,
          });
        } else {
          await tx.bookCopy.update({
            where: { id: detail.copyId },
            data: { availabilityStatus: AvailabilityStatus.AVAILABLE },
          });
        }
      } else if (item.conditionStatus === 'DAMAGED') {
        await tx.bookCopy.update({
          where: { id: detail.copyId },
          data: {
            availabilityStatus: AvailabilityStatus.MAINTENANCE,
            conditionStatus: ConditionStatus.DAMAGED,
          },
        });
      } else {
        await tx.bookCopy.update({
          where: { id: detail.copyId },
          data: {
            availabilityStatus: AvailabilityStatus.LOST,
            conditionStatus: ConditionStatus.LOST,
          },
        });
      }
    }

    await AuditService.log(librarianId, 'RETURN', 'BORROW_RECORD', recordId, tx);
    return tx.borrowRecord.findUniqueOrThrow({
      where: { id: recordId },
      include: borrowRecordInclude,
    });
  });

  // Send reservation-ready emails outside the DB transaction so SMTP latency/errors cannot roll back returns.
  for (const notification of readyNotifications) {
    try {
      await NotificationService.sendReservationReady(notification);
    } catch (error) {
      console.error('Failed to send reservation-ready notification', error);
    }
  }

  return updatedRecord;
}

/**
 * Extends the due date of an active borrow detail if the borrower owns it,
 * is within the role's renewal limit, is not overdue, and no other reader is waiting in queue.
 */
export async function renewBorrow(memberId: string, detailId: string) {
  return prisma.$transaction(async (tx) => {
    const detail = await tx.borrowDetail.findUnique({
      where: { id: detailId },
      include: {
        borrowRecord: true,
        copy: { include: { book: true } },
      },
    });
    if (!detail) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'Borrow detail not found');
    }
    if (detail.borrowRecord.borrowerId !== memberId) {
      throw new AppError(403, ErrorCode.FORBIDDEN, 'This borrow detail does not belong to you');
    }
    if (detail.returnDate !== null) {
      throw new AppError(409, ErrorCode.ALREADY_RETURNED, 'This book has already been returned');
    }

    const user = await tx.user.findUnique({ where: { id: memberId } });
    if (!user || user.isDeleted) {
      throw new AppError(404, ErrorCode.USER_NOT_FOUND, 'User not found');
    }
    const maxRenewals = await SettingService.getForRole(user.role, 'MAX_RENEWALS', tx);
    const loanDays = await SettingService.getForRole(user.role, 'LOAN_DAYS', tx);
    if (detail.renewalCount >= maxRenewals) {
      throw new AppError(422, ErrorCode.ALREADY_RENEWED_MAX, `Maximum renewals (${maxRenewals}) reached`);
    }
    if (detail.dueDate < new Date()) {
      throw new AppError(422, ErrorCode.OVERDUE_CANNOT_RENEW, 'Cannot renew overdue book. Please return it.');
    }

    const pendingReservation = await tx.reservation.findFirst({
      where: { bookId: detail.copy.bookId, status: 'PENDING' },
    });
    if (pendingReservation) {
      throw new AppError(
        422,
        ErrorCode.RENEW_RESERVATION_EXISTS,
        'Cannot renew: another user has reserved this book',
      );
    }

    const updatedDetail = await tx.borrowDetail.update({
      where: { id: detailId },
      data: {
        dueDate: new Date(detail.dueDate.getTime() + loanDays * 24 * 60 * 60 * 1000),
        renewalCount: detail.renewalCount + 1,
      },
      include: {
        borrowRecord: true,
        copy: { include: { book: true } },
      },
    });
    await AuditService.log(memberId, 'RENEW', 'BORROW_DETAIL', detailId, tx);
    return updatedDetail;
  });
}

function borrowRecordWhere(query: BorrowListQuery): Prisma.BorrowRecordWhereInput {
  return {
    ...(query.borrowerId && { borrowerId: query.borrowerId }),
    ...(query.librarianId && { librarianId: query.librarianId }),
    ...(query.status && { details: { some: { status: query.status } } }),
  };
}

/**
 * Lists paginated borrow records filtered by borrower, librarian, or detail status.
 */
export async function getAll(query: BorrowListQuery) {
  const where = borrowRecordWhere(query);
  const [items, total] = await prisma.$transaction([
    prisma.borrowRecord.findMany({
      where,
      include: borrowRecordInclude,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { borrowDate: 'desc' },
    }),
    prisma.borrowRecord.count({ where }),
  ]);
  return { items, total, page: query.page, limit: query.limit };
}

/**
 * Lists paginated borrow records belonging to the authenticated borrower.
 */
export async function getMyBorrows(memberId: string, query: MyBorrowsQuery) {
  return getAll({
    borrowerId: memberId,
    status: query.status,
    page: query.page,
    limit: query.limit,
  });
}

/**
 * Returns all unreturned borrow details past their due date, enriched with computed overdue days.
 */
export async function getOverdue() {
  const now = new Date();
  const details = await prisma.borrowDetail.findMany({
    where: {
      returnDate: null,
      dueDate: { lt: now },
      status: { in: [BorrowDetailStatus.BORROWED, BorrowDetailStatus.OVERDUE] },
    },
    include: {
      borrowRecord: {
        include: {
          borrower: {
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true,
              studentOrStaffCode: true,
            },
          },
        },
      },
      copy: { include: { book: true } },
    },
    orderBy: { dueDate: 'asc' },
  });
  return details.map((detail) => ({
    ...detail,
    daysOverdue: Math.ceil((now.getTime() - detail.dueDate.getTime()) / (1000 * 60 * 60 * 24)),
  }));
}

