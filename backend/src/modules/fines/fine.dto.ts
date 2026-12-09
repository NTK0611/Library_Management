export type FineListQuery = {
  userId?: string;
  isPaid?: boolean;
  reason?: 'OVERDUE' | 'DAMAGED' | 'LOST';
  page: number;
  limit: number;
};

