export type CreateBorrowDto = {
  borrowerId: string;
  copyIds: string[];
};

export type ReturnBorrowDto = {
  details: Array<{
    copyId: string;
    conditionStatus: 'GOOD' | 'DAMAGED' | 'LOST';
    damageFineAmount?: number;
    lostFineAmount?: number;
  }>;
};

