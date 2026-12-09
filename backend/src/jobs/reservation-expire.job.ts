import cron from 'node-cron';
import { AvailabilityStatus, ReservationStatus } from '@prisma/client';
import { prisma } from '../database/prisma.client';
import { AuditService } from '../modules/audit-logs/audit.service';
import { NotificationService } from '../modules/notifications/notification.service';
import { SETTING_KEYS, SettingService } from '../modules/settings/setting.service';
import { dateUtils, VN_TIMEZONE } from '../utils/date.util';

/**
 * Tự động hủy các lượt giữ sách đặt trước (READY) đã quá expiresAt,
 * chuyển bản sao cho người đứng đầu hàng đợi PENDING tiếp theo (hoặc trả bản sao về AVAILABLE),
 * ghi AuditLog và gửi email thông báo.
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

    await prisma.$transaction(async (tx) => {
      // 1. Đánh dấu hết hạn
      await tx.reservation.update({
        where: { id: resv.id },
        data: { status: ReservationStatus.EXPIRED },
      });

      await AuditService.log(null, 'EXPIRE_RESERVATION', 'RESERVATION', resv.id, tx, {
        details: { userId: resv.userId, bookId: resv.bookId, copyId: resv.copyId },
      });

      // 2. Xử lý bản sao vừa giải phóng (nếu có và còn nguyên vẹn)
      if (resv.copy && !resv.copy.isDeleted && resv.copy.conditionStatus === 'GOOD') {
        const nextPending = await tx.reservation.findFirst({
          where: {
            bookId: resv.bookId,
            status: ReservationStatus.PENDING,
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
              copyId: resv.copy.id,
              status: ReservationStatus.READY,
              readyAt: now,
              expiresAt: nextExpiresAt,
            },
          });
          await tx.bookCopy.update({
            where: { id: resv.copy.id },
            data: { availabilityStatus: AvailabilityStatus.RESERVED },
          });
          await AuditService.log(null, 'ASSIGN_RESERVATION_NEXT', 'RESERVATION', nextPending.id, tx, {
            details: { copyId: resv.copy.id, previousReservationId: resv.id },
          });

          nextAssigned = {
            reservationId: nextPending.id,
            user: nextPending.user,
            barcode: resv.copy.barcode,
            expiresAt: nextExpiresAt,
          };
          reassignedCount += 1;
        } else {
          await tx.bookCopy.update({
            where: { id: resv.copy.id },
            data: { availabilityStatus: AvailabilityStatus.AVAILABLE },
          });
          releasedCount += 1;
        }
      }
    });

    expiredCount += 1;

    // 3. Gửi email thông báo ngoài transaction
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

export const scheduleReservationExpireJob = () => {
  // Chạy mỗi giờ vào phút thứ 0 theo giờ Việt Nam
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
