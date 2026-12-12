import { NotificationStatus, NotificationType } from '@prisma/client';
import { sendMail } from '../../config/mailer.config';
import { prisma } from '../../database/prisma.client';
import { dateUtils } from '../../utils/date.util';

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

type SendNotificationInput = {
  userId: string;
  recipientEmail: string;
  type: NotificationType;
  refId: string;
  periodKey: string;
  subject: string;
  html: string;
  text: string;
};

export const NotificationService = {
  /**
   * Sends an email notification at most once per `(type, refId, periodKey)` deduplication key
   * persisted in `notification_logs`.
   */
  async sendOnce(input: SendNotificationInput): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
    const existing = await prisma.notificationLog.findUnique({
      where: {
        type_refId_periodKey: {
          type: input.type,
          refId: input.refId,
          periodKey: input.periodKey,
        },
      },
    });

    if (existing && existing.status === NotificationStatus.SENT) {
      return { sent: false, skipped: true };
    }

    try {
      await sendMail({
        to: input.recipientEmail,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });

      await prisma.notificationLog.upsert({
        where: {
          type_refId_periodKey: {
            type: input.type,
            refId: input.refId,
            periodKey: input.periodKey,
          },
        },
        update: { status: NotificationStatus.SENT, errorMessage: null, sentAt: new Date() },
        create: {
          userId: input.userId,
          type: input.type,
          refId: input.refId,
          periodKey: input.periodKey,
          recipientEmail: input.recipientEmail,
          subject: input.subject,
          status: NotificationStatus.SENT,
        },
      });

      return { sent: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      await prisma.notificationLog.upsert({
        where: {
          type_refId_periodKey: {
            type: input.type,
            refId: input.refId,
            periodKey: input.periodKey,
          },
        },
        update: { status: NotificationStatus.FAILED, errorMessage, sentAt: new Date() },
        create: {
          userId: input.userId,
          type: input.type,
          refId: input.refId,
          periodKey: input.periodKey,
          recipientEmail: input.recipientEmail,
          subject: input.subject,
          status: NotificationStatus.FAILED,
          errorMessage,
        },
      });
      return { sent: false, error: errorMessage };
    }
  },

  async sendDueSoonReminder(params: {
    userId: string;
    email: string;
    fullName: string;
    borrowDetailId: string;
    bookTitle: string;
    barcode: string;
    dueDate: Date;
  }) {
    const dueStr = dateUtils.formatVNDate(params.dueDate);
    const periodKey = dateUtils.formatPeriodKeyVN(new Date());
    const safeName = escapeHtml(params.fullName);
    const safeTitle = escapeHtml(params.bookTitle);
    const safeBarcode = escapeHtml(params.barcode);
    return NotificationService.sendOnce({
      userId: params.userId,
      recipientEmail: params.email,
      type: NotificationType.DUE_SOON,
      refId: params.borrowDetailId,
      periodKey,
      subject: `[Thư viện] Nhắc sắp đến hạn trả sách: ${params.bookTitle}`,
      html: `<p>Xin chào <strong>${safeName}</strong>,</p>
        <p>Cuốn sách <strong>${safeTitle}</strong> (Mã bản sao: <code>${safeBarcode}</code>) sẽ đến hạn trả vào ngày <strong>${dueStr}</strong>.</p>
        <p>Vui lòng trả sách đúng hạn hoặc thực hiện gia hạn trên hệ thống để tránh phát sinh phí phạt.</p>`,
      text: `Xin chào ${params.fullName}, sách "${params.bookTitle}" (${params.barcode}) sẽ đến hạn trả vào ngày ${dueStr}.`,
    });
  },

  async sendOverdueReminder(params: {
    userId: string;
    email: string;
    fullName: string;
    borrowDetailId: string;
    bookTitle: string;
    barcode: string;
    dueDate: Date;
    overdueDays: number;
    estimatedFine: number;
  }) {
    const dueStr = dateUtils.formatVNDate(params.dueDate);
    const periodKey = dateUtils.formatPeriodKeyVN(new Date());
    const fineFormatted = params.estimatedFine.toLocaleString('vi-VN');
    const safeName = escapeHtml(params.fullName);
    const safeTitle = escapeHtml(params.bookTitle);
    const safeBarcode = escapeHtml(params.barcode);
    return NotificationService.sendOnce({
      userId: params.userId,
      recipientEmail: params.email,
      type: NotificationType.OVERDUE,
      refId: params.borrowDetailId,
      periodKey,
      subject: `[Thư viện] Thông báo quá hạn trả sách (${params.overdueDays} ngày): ${params.bookTitle}`,
      html: `<p>Xin chào <strong>${safeName}</strong>,</p>
        <p>Cuốn sách <strong>${safeTitle}</strong> (Mã bản sao: <code>${safeBarcode}</code>) đã quá hạn trả kể từ ngày <strong>${dueStr}</strong> (quá hạn <strong>${params.overdueDays} ngày</strong>).</p>
        <p>Phí phạt tạm tính hiện tại: <strong>${fineFormatted} VNĐ</strong>. Vui lòng hoàn trả sách sớm nhất tại quầy thư viện.</p>`,
      text: `Xin chào ${params.fullName}, sách "${params.bookTitle}" (${params.barcode}) đã quá hạn ${params.overdueDays} ngày (hạn trả ${dueStr}). Phí phạt tạm tính: ${fineFormatted} VNĐ.`,
    });
  },

  async sendReservationReady(params: {
    userId: string;
    email: string;
    fullName: string;
    reservationId: string;
    bookTitle: string;
    barcode: string;
    expiresAt: Date;
  }) {
    const expireStr = dateUtils.formatVNDateTime(params.expiresAt);
    const safeName = escapeHtml(params.fullName);
    const safeTitle = escapeHtml(params.bookTitle);
    const safeBarcode = escapeHtml(params.barcode);
    return NotificationService.sendOnce({
      userId: params.userId,
      recipientEmail: params.email,
      type: NotificationType.RESERVATION_READY,
      refId: params.reservationId,
      periodKey: 'READY',
      subject: `[Thư viện] Sách đặt trước đã sẵn sàng: ${params.bookTitle}`,
      html: `<p>Xin chào <strong>${safeName}</strong>,</p>
        <p>Sách bạn đặt trước <strong>${safeTitle}</strong> (Mã bản sao: <code>${safeBarcode}</code>) đã sẵn sàng tại quầy thư viện.</p>
        <p>Lượt giữ sách có hiệu lực đến <strong>${expireStr}</strong>. Vui lòng đến nhận sách trước thời điểm này.</p>`,
      text: `Xin chào ${params.fullName}, sách đặt trước "${params.bookTitle}" (${params.barcode}) đã sẵn sàng. Hạn giữ đến ${expireStr}.`,
    });
  },

  async sendReservationExpired(params: {
    userId: string;
    email: string;
    fullName: string;
    reservationId: string;
    bookTitle: string;
  }) {
    const safeName = escapeHtml(params.fullName);
    const safeTitle = escapeHtml(params.bookTitle);
    return NotificationService.sendOnce({
      userId: params.userId,
      recipientEmail: params.email,
      type: NotificationType.RESERVATION_EXPIRED,
      refId: params.reservationId,
      periodKey: 'EXPIRED',
      subject: `[Thư viện] Lượt giữ sách đặt trước đã hết hạn: ${params.bookTitle}`,
      html: `<p>Xin chào <strong>${safeName}</strong>,</p>
        <p>Lượt giữ sách đặt trước cho đầu sách <strong>${safeTitle}</strong> đã hết hạn và hệ thống đã chuyển quyền nhận sách cho độc giả kế tiếp.</p>`,
      text: `Xin chào ${params.fullName}, lượt giữ sách đặt trước "${params.bookTitle}" đã hết hạn.`,
    });
  },
};
