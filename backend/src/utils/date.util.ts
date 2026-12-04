export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Trả về thời điểm hiện tại */
export const nowVN = (): Date => new Date();

/** Định dạng ngày theo chuẩn YYYY-MM-DD ở múi giờ Việt Nam (Asia/Ho_Chi_Minh) */
export const formatPeriodKeyVN = (date: Date = new Date()): string => {
  const vnDate = new Date(date.getTime() + VN_OFFSET_MS);
  const year = vnDate.getUTCFullYear();
  const month = String(vnDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnDate.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/** Định dạng ngày giờ dễ đọc theo múi giờ Việt Nam (dd/MM/yyyy HH:mm) */
export const formatVNDateTime = (date: Date): string => {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
};

/** Định dạng chỉ ngày theo múi giờ Việt Nam (dd/MM/yyyy) */
export const formatVNDate = (date: Date): string => {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
};

/** Lấy 00:00:00.000 của ngày đó theo giờ Việt Nam (trả về Date UTC tương ứng) */
export const startOfDayVN = (date: Date = new Date()): Date => {
  const vnDate = new Date(date.getTime() + VN_OFFSET_MS);
  const startUtcMs = Date.UTC(vnDate.getUTCFullYear(), vnDate.getUTCMonth(), vnDate.getUTCDate()) - VN_OFFSET_MS;
  return new Date(startUtcMs);
};

/** Lấy 23:59:59.999 của ngày đó theo giờ Việt Nam (trả về Date UTC tương ứng) */
export const endOfDayVN = (date: Date = new Date()): Date => {
  return new Date(startOfDayVN(date).getTime() + DAY_MS - 1);
};

/** Cộng/trừ số ngày */
export const addDaysVN = (date: Date, days: number): Date => {
  return new Date(date.getTime() + days * DAY_MS);
};

/** Số ngày chênh lệch (làm tròn lên, tối thiểu 0) giữa 2 mốc thời gian (to - from) */
export const diffDaysVN = (from: Date, to: Date): number => {
  const diff = to.getTime() - from.getTime();
  if (diff <= 0) return 0;
  return Math.ceil(diff / DAY_MS);
};

export const dateUtils = {
  VN_TIMEZONE,
  nowVN,
  formatPeriodKeyVN,
  formatVNDateTime,
  formatVNDate,
  startOfDayVN,
  endOfDayVN,
  addDaysVN,
  diffDaysVN,
};
