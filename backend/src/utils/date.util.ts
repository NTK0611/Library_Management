export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Returns the current timestamp. */
export const nowVN = (): Date => new Date();

/** Formats a date as `YYYY-MM-DD` in Vietnam time (`Asia/Ho_Chi_Minh`) for deduplication keys. */
export const formatPeriodKeyVN = (date: Date = new Date()): string => {
  const vnDate = new Date(date.getTime() + VN_OFFSET_MS);
  const year = vnDate.getUTCFullYear();
  const month = String(vnDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnDate.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/** Formats a timestamp as `dd/MM/yyyy HH:mm` in Vietnam time (`Asia/Ho_Chi_Minh`). */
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

/** Formats a date as `dd/MM/yyyy` in Vietnam time (`Asia/Ho_Chi_Minh`). */
export const formatVNDate = (date: Date): string => {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
};

/** Returns the UTC Date corresponding to `00:00:00.000` in Vietnam time for the given date. */
export const startOfDayVN = (date: Date = new Date()): Date => {
  const vnDate = new Date(date.getTime() + VN_OFFSET_MS);
  const startUtcMs = Date.UTC(vnDate.getUTCFullYear(), vnDate.getUTCMonth(), vnDate.getUTCDate()) - VN_OFFSET_MS;
  return new Date(startUtcMs);
};

/** Returns the UTC Date corresponding to `23:59:59.999` in Vietnam time for the given date. */
export const endOfDayVN = (date: Date = new Date()): Date => {
  return new Date(startOfDayVN(date).getTime() + DAY_MS - 1);
};

/** Adds (or subtracts) the specified number of calendar days. */
export const addDaysVN = (date: Date, days: number): Date => {
  return new Date(date.getTime() + days * DAY_MS);
};

/** Computes whole days elapsed between `from` and `to` (rounded up, minimum 0). */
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
