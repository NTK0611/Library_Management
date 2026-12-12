import cron from 'node-cron';
import { BorrowDetailStatus } from '@prisma/client';
import { prisma } from '../database/prisma.client';
import { NotificationService } from '../modules/notifications/notification.service';
import { SETTING_KEYS, SettingService } from '../modules/settings/setting.service';
import { dateUtils, VN_TIMEZONE } from '../utils/date.util';

/**
 * Scans active borrow details and sends due-soon and overdue email reminders.
 * Also transitions overdue `BORROWED` records to `OVERDUE` status before dispatching reminders.
 */
export async function runEmailReminderJob(): Promise<{
  dueSoonSent: number;
  overdueSent: number;
  skipped: number;
  failed: number;
}> {
  const now = dateUtils.nowVN();
  const [remindBeforeDays, finePerDay] = await Promise.all([
    SettingService.getNumber(SETTING_KEYS.REMIND_BEFORE_DAYS).catch(() => 2),
    SettingService.getNumber(SETTING_KEYS.FINE_PER_DAY).catch(() => 5000),
  ]);

  const remindCutoff = dateUtils.addDaysVN(now, remindBeforeDays);

  let dueSoonSent = 0;
  let overdueSent = 0;
  let skipped = 0;
  let failed = 0;

  // 1. Due-soon borrows (now <= dueDate <= now + REMIND_BEFORE_DAYS)
  const dueSoonDetails = await prisma.borrowDetail.findMany({
    where: {
      returnDate: null,
      status: BorrowDetailStatus.BORROWED,
      dueDate: { gte: now, lte: remindCutoff },
    },
    include: {
      copy: { include: { book: { select: { title: true } } } },
      borrowRecord: {
        include: { borrower: { select: { id: true, email: true, fullName: true } } },
      },
    },
  });

  for (const detail of dueSoonDetails) {
    const result = await NotificationService.sendDueSoonReminder({
      userId: detail.borrowRecord.borrower.id,
      email: detail.borrowRecord.borrower.email,
      fullName: detail.borrowRecord.borrower.fullName,
      borrowDetailId: detail.id,
      bookTitle: detail.copy.book.title,
      barcode: detail.copy.barcode,
      dueDate: detail.dueDate,
    });
    if (result.sent) dueSoonSent += 1;
    else if (result.skipped) skipped += 1;
    else failed += 1;
  }

  // 2. Overdue borrows (unreturned and past dueDate)
  const overdueDetails = await prisma.borrowDetail.findMany({
    where: {
      returnDate: null,
      status: { in: [BorrowDetailStatus.BORROWED, BorrowDetailStatus.OVERDUE] },
      dueDate: { lt: now },
    },
    include: {
      copy: { include: { book: { select: { title: true } } } },
      borrowRecord: {
        include: { borrower: { select: { id: true, email: true, fullName: true } } },
      },
    },
  });

  for (const detail of overdueDetails) {
    if (detail.status === BorrowDetailStatus.BORROWED) {
      await prisma.borrowDetail.update({
        where: { id: detail.id },
        data: { status: BorrowDetailStatus.OVERDUE },
      });
    }

    const overdueDays = Math.max(1, dateUtils.diffDaysVN(detail.dueDate, now));
    const estimatedFine = overdueDays * finePerDay;

    const result = await NotificationService.sendOverdueReminder({
      userId: detail.borrowRecord.borrower.id,
      email: detail.borrowRecord.borrower.email,
      fullName: detail.borrowRecord.borrower.fullName,
      borrowDetailId: detail.id,
      bookTitle: detail.copy.book.title,
      barcode: detail.copy.barcode,
      dueDate: detail.dueDate,
      overdueDays,
      estimatedFine,
    });
    if (result.sent) overdueSent += 1;
    else if (result.skipped) skipped += 1;
    else failed += 1;
  }

  return { dueSoonSent, overdueSent, skipped, failed };
}

/**
 * Schedules the daily due-soon and overdue reminder job at 08:00 Asia/Ho_Chi_Minh time.
 */
export const scheduleEmailJob = () => {
  return cron.schedule(
    '0 8 * * *',
    async () => {
      try {
        const stats = await runEmailReminderJob();
        console.log('[EmailJob] Completed:', stats);
      } catch (error) {
        console.error('[EmailJob] Failed:', error);
      }
    },
    { timezone: VN_TIMEZONE },
  );
};
