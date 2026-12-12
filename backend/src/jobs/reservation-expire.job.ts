import cron from 'node-cron';
import { AvailabilityStatus, ConditionStatus, ReservationStatus, UserStatus } from '@prisma/client';
import { prisma } from '../database/prisma.client';
import { AuditService } from '../modules/audit-logs/audit.service';
import { NotificationService } from '../modules/notifications/notification.service';
import { SETTING_KEYS, SettingService } from '../modules/settings/setting.service';
import { dateUtils, VN_TIMEZONE } from '../utils/date.util';

/**
 * Expires overdue `READY` reservations past `expiresAt`, reassigns the freed copy to the next
 * `PENDING` reservation in FIFO order (or releases it to `AVAILABLE`), writes audit logs,
 * and dispatches notification emails outside the database transaction.
 */
export async function runReservationExpireJob(): Promise<{
  expiredCount: number;
  reassignedCount: number;
  releasedCount: number;
}> {
  const now = dateUtils.nowVN();
  const holdDays = await SettingService.getNumber(SETTING_KEYS.RESERVE_HOLD_DAYS).catch(() => 3);

  const overdueReady = await prisma.reservation.findMany({
    where: {
      status: ReservationStatus.READY,
      expiresAt: { lt: now },
    },
    include: {
      user: { select: { id: true, email: true, fullName: true } },
      book: { select: { id: true, title: true } },
      copy: { select: { id: true, barcode: true, isDeleted: true, conditionStatus: true } },
    },
  });

  let expiredCount = 0;
  let reassignedCount = 0;
  let releasedCount = 0;

  for (const resv of overdueReady) {
    let nextAssigned:
      | {
          reservationId: string;
          user: { id: string; email: string; fullName: string };
          barcode: string;
          expiresAt: Date;
        }
      | undefined;

    let didExpire = false;

    await prisma.$transaction(async (tx) => {
      // 1. Atomic check-and-update: only expire if the reservation is still READY.
      const claimed = await tx.reservation.updateMany({
        where: { id: resv.id, status: ReservationStatus.READY },
        data: { status: ReservationStatus.EXPIRED },
      });
      if (claimed.count === 0) {
        return;
      }
      didExpire = true;

      await AuditService.log(null, 'EXPIRE_RESERVATION', 'RESERVATION', resv.id, tx, {
        details: { userId: resv.userId, bookId: resv.bookId, copyId: resv.copyId },
      });

      // 2. Re-read the held copy inside the transaction to prevent concurrent reassignment races.
      if (resv.copyId) {
        const liveCopy = await tx.bookCopy.findUnique({
          where: { id: resv.copyId },
          select: {
            id: true,
            barcode: true,
            isDeleted: true,
            conditionStatus: true,
            availabilityStatus: true,
          },
        });

        if (
          liveCopy &&
          !liveCopy.isDeleted &&
          liveCopy.conditionStatus === ConditionStatus.GOOD &&
          liveCopy.availabilityStatus === AvailabilityStatus.RESERVED
        ) {
          const nextPending = await tx.reservation.findFirst({
            where: {
              bookId: resv.bookId,
              status: ReservationStatus.PENDING,
              user: { status: UserStatus.ACTIVE, isDeleted: false },
            },
            orderBy: { createdAt: 'asc' },
            include: {
              user: { select: { id: true, email: true, fullName: true } },
            },
          });

          if (nextPending) {
            const nextExpiresAt = dateUtils.addDaysVN(now, holdDays);
            await tx.reservation.update({
              where: { id: nextPending.id },
              data: {
                copyId: liveCopy.id,
                status: ReservationStatus.READY,
                readyAt: now,
                expiresAt: nextExpiresAt,
              },
            });
            await tx.bookCopy.update({
              where: { id: liveCopy.id },
              data: { availabilityStatus: AvailabilityStatus.RESERVED },
            });
            await AuditService.log(null, 'ASSIGN_RESERVATION_NEXT', 'RESERVATION', nextPending.id, tx, {
              details: { copyId: liveCopy.id, previousReservationId: resv.id },
            });

            nextAssigned = {
              reservationId: nextPending.id,
              user: nextPending.user,
              barcode: liveCopy.barcode,
              expiresAt: nextExpiresAt,
            };
            reassignedCount += 1;
          } else {
            await tx.bookCopy.update({
              where: { id: liveCopy.id },
              data: { availabilityStatus: AvailabilityStatus.AVAILABLE },
            });
            releasedCount += 1;
          }
        }
      }
    });

    if (!didExpire) {
      continue;
    }

    expiredCount += 1;

    // 3. Dispatch email notifications after the transaction commits.
    await NotificationService.sendReservationExpired({
      userId: resv.user.id,
      email: resv.user.email,
      fullName: resv.user.fullName,
      reservationId: resv.id,
      bookTitle: resv.book.title,
    });

    if (nextAssigned) {
      await NotificationService.sendReservationReady({
        userId: nextAssigned.user.id,
        email: nextAssigned.user.email,
        fullName: nextAssigned.user.fullName,
        reservationId: nextAssigned.reservationId,
        bookTitle: resv.book.title,
        barcode: nextAssigned.barcode,
        expiresAt: nextAssigned.expiresAt,
      });
    }
  }

  return { expiredCount, reassignedCount, releasedCount };
}

/**
 * Schedules the reservation expiration job hourly on the hour (Asia/Ho_Chi_Minh time).
 */
export const scheduleReservationExpireJob = () => {
  return cron.schedule(
    '0 * * * *',
    async () => {
      try {
        const stats = await runReservationExpireJob();
        if (stats.expiredCount > 0) {
          console.log('[ReservationExpireJob] Completed:', stats);
        }
      } catch (error) {
        console.error('[ReservationExpireJob] Failed:', error);
      }
    },
    { timezone: VN_TIMEZONE },
  );
};
