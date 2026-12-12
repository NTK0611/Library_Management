import { AvailabilityStatus, Prisma } from '@prisma/client';
import { prisma } from '../../database/prisma.client';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { AuditService } from '../audit-logs/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { SettingService } from '../settings/setting.service';
import { CreateReservationDto, ReservationListQuery } from './reservation.dto';

const reservationInclude = {
  user: { select: { id: true, fullName: true, email: true, role: true } },
  book: { select: { id: true, title: true, isbn: true, coverImageUrl: true } },
  copy: { select: { id: true, barcode: true, shelfLocation: true } },
} satisfies Prisma.ReservationInclude;

/**
 * Enqueues a reader into a book's FIFO reservation queue when all GOOD copies are currently
 * checked out or reserved, preventing duplicate active reservations per user/book.
 */
export async function createReservation(memberId: string, dto: CreateReservationDto) {
  return prisma.$transaction(async (tx) => {
    const book = await tx.book.findUnique({
      where: { id: dto.bookId },
      include: { copies: { where: { isDeleted: false } } },
    });
    if (!book || book.isDeleted) {
      throw new AppError(404, ErrorCode.BOOK_NOT_FOUND, 'Book not found');
    }

    const availableCopies = book.copies.filter(
      (copy) =>
        copy.availabilityStatus === AvailabilityStatus.AVAILABLE &&
        copy.conditionStatus === 'GOOD',
    );
    if (availableCopies.length > 0) {
      throw new AppError(
        400,
        ErrorCode.BOOK_IS_AVAILABLE,
        'Book is currently available. Please borrow it directly.',
      );
    }
    const hasReservableCopy = book.copies.some(
      (copy) =>
        copy.conditionStatus === 'GOOD' &&
        (copy.availabilityStatus === AvailabilityStatus.BORROWED ||
          copy.availabilityStatus === AvailabilityStatus.RESERVED),
    );
    if (!hasReservableCopy) {
      throw new AppError(
        422,
        ErrorCode.BOOK_UNAVAILABLE,
        'This book has no copy that can be reserved',
      );
    }

    const existing = await tx.reservation.findFirst({
      where: {
        userId: memberId,
        bookId: dto.bookId,
        status: { in: ['PENDING', 'READY'] },
      },
    });
    if (existing) {
      throw new AppError(
        409,
        ErrorCode.RESERVATION_EXISTS,
        'You already have an active reservation for this book',
      );
    }

    const reservation = await tx.reservation.create({
      data: {
        userId: memberId,
        bookId: dto.bookId,
        status: 'PENDING',
      },
      include: reservationInclude,
    });

    await AuditService.log(memberId, 'CREATE_RESERVATION', 'RESERVATION', reservation.id, tx);
    const queuePosition = await tx.reservation.count({
      where: {
        bookId: dto.bookId,
        status: 'PENDING',
        createdAt: { lte: reservation.reservedAt },
      },
    });
    return { ...reservation, queuePosition };
  });
}

/**
 * Cancels a PENDING or READY reservation. If a copy was being held, atomically reassigns it
 * to the next active PENDING reader in FIFO order or releases it back to AVAILABLE.
 */
export async function cancelReservation(
  memberId: string,
  reservationId: string,
  requesterRole: string,
) {
  const { updatedReservation, readyNotification } = await prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
      include: { copy: true },
    });
    if (!reservation) {
      throw new AppError(404, ErrorCode.RESERVATION_NOT_FOUND, 'Reservation not found');
    }

    if (
      (requesterRole === 'STUDENT' || requesterRole === 'LECTURER') &&
      reservation.userId !== memberId
    ) {
      throw new AppError(403, ErrorCode.FORBIDDEN, 'You can only cancel your own reservations');
    }
    if (reservation.status !== 'PENDING' && reservation.status !== 'READY') {
      throw new AppError(
        409,
        ErrorCode.CONFLICT,
        `Cannot cancel reservation with status ${reservation.status}`,
      );
    }

    const heldCopyId = reservation.status === 'READY' ? reservation.copyId : null;
    const now = new Date();
    const updatedReservation = await tx.reservation.update({
      where: { id: reservationId },
      data: { status: 'CANCELLED', cancelledAt: now },
      include: reservationInclude,
    });
    let readyNotification: Parameters<typeof NotificationService.sendReservationReady>[0] | null =
      null;

    if (heldCopyId) {
      const nextReservation = await tx.reservation.findFirst({
        where: {
          bookId: reservation.bookId,
          status: 'PENDING',
          user: { status: 'ACTIVE', isDeleted: false },
        },
        orderBy: { createdAt: 'asc' },
        include: {
          user: { select: { id: true, email: true, fullName: true } },
          book: { select: { title: true } },
        },
      });
      if (nextReservation) {
        const holdDays = await SettingService.getNumber('RESERVE_HOLD_DAYS', tx);
        const expiresAt = new Date(now.getTime() + holdDays * 24 * 60 * 60 * 1000);
        // Guard against concurrent claim of the same PENDING reservation.
        const assigned = await tx.reservation.updateMany({
          where: { id: nextReservation.id, status: 'PENDING' },
          data: {
            status: 'READY',
            copyId: heldCopyId,
            readyAt: now,
            expiresAt,
          },
        });
        if (assigned.count === 1) {
          const copy = await tx.bookCopy.update({
            where: { id: heldCopyId },
            data: { availabilityStatus: AvailabilityStatus.RESERVED },
            select: { barcode: true },
          });
          readyNotification = {
            userId: nextReservation.user.id,
            email: nextReservation.user.email,
            fullName: nextReservation.user.fullName,
            reservationId: nextReservation.id,
            bookTitle: nextReservation.book.title,
            barcode: copy.barcode,
            expiresAt,
          };
        } else {
          await tx.bookCopy.update({
            where: { id: heldCopyId },
            data: { availabilityStatus: AvailabilityStatus.AVAILABLE },
          });
        }
      } else {
        await tx.bookCopy.update({
          where: { id: heldCopyId },
          data: { availabilityStatus: AvailabilityStatus.AVAILABLE },
        });
      }
    }

    await AuditService.log(memberId, 'CANCEL_RESERVATION', 'RESERVATION', reservationId, tx);
    return { updatedReservation, readyNotification };
  });

  if (readyNotification) {
    try {
      await NotificationService.sendReservationReady(readyNotification);
    } catch (error) {
      console.error('Failed to send reservation-ready notification', error);
    }
  }
  return updatedReservation;
}

/**
 * Lists paginated reservations and computes live FIFO `queuePosition` values for PENDING entries
 * in a single batched query per page.
 */
export async function getAll(query: ReservationListQuery) {
  const where: Prisma.ReservationWhereInput = {
    ...(query.userId && { userId: query.userId }),
    ...(query.bookId && { bookId: query.bookId }),
    ...(query.status && { status: query.status }),
  };
  const [reservations, total] = await prisma.$transaction([
    prisma.reservation.findMany({
      where,
      include: reservationInclude,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.reservation.count({ where }),
  ]);
  const pendingBookIds = [
    ...new Set(
      reservations
        .filter((reservation) => reservation.status === 'PENDING')
        .map((reservation) => reservation.bookId),
    ),
  ];
  const pendingReservations = pendingBookIds.length
    ? await prisma.reservation.findMany({
        where: { bookId: { in: pendingBookIds }, status: 'PENDING' },
        select: { id: true, bookId: true, reservedAt: true },
        orderBy: { createdAt: 'asc' },
      })
    : [];
  const reservationIdsByBook = new Map<string, string[]>();
  for (const pendingReservation of pendingReservations) {
    const reservationIds = reservationIdsByBook.get(pendingReservation.bookId) ?? [];
    reservationIds.push(pendingReservation.id);
    reservationIdsByBook.set(pendingReservation.bookId, reservationIds);
  }

  const queuePositionByReservation = new Map<string, number>();
  for (const reservationIds of reservationIdsByBook.values()) {
    reservationIds.forEach((reservationId, index) => {
      queuePositionByReservation.set(reservationId, index + 1);
    });
  }

  const items = reservations.map((reservation) => {
    if (reservation.status !== 'PENDING') return reservation;
    return {
      ...reservation,
      queuePosition: queuePositionByReservation.get(reservation.id),
    };
  });
  return { items, total, page: query.page, limit: query.limit };
}

/**
 * Lists paginated reservations belonging to the authenticated reader.
 */
export async function getMyReservations(
  memberId: string,
  query: Pick<ReservationListQuery, 'page' | 'limit'>,
) {
  return getAll({ ...query, userId: memberId });
}

