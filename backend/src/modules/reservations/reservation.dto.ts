export type CreateReservationDto = {
  bookId: string;
};

export type ReservationListQuery = {
  userId?: string;
  bookId?: string;
  status?: 'PENDING' | 'READY' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED';
  page: number;
  limit: number;
};

