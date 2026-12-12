import { env } from '../config/env.config';
import { scheduleEmailJob } from './email.job';
import { scheduleReservationExpireJob } from './reservation-expire.job';

export const startCronJobs = (): void => {
  if (!env.enableCronJobs) {
    console.log('[CronJobs] Disabled via ENABLE_CRON_JOBS=false');
    return;
  }
  scheduleEmailJob();
  scheduleReservationExpireJob();
  console.log('[CronJobs] Scheduled EmailJob (daily 08:00 VN) & ReservationExpireJob (hourly)');
};
