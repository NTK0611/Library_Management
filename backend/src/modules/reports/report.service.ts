import { AvailabilityStatus, Prisma, ReservationStatus, Role, UserStatus } from '@prisma/client';
import { prisma } from '../../database/prisma.client';

export const ReportService = {
  async getSummary() {
    const now = new Date();

    const [
      totalBooks,
      deletedBooks,
      copyStatusCounts,
      softDeletedCopies,
      userRoleCounts,
      lockedUsers,
      totalBorrowRecords,
      activeBorrows,
      overdueBorrows,
      unpaidFinesAgg,
      paidFinesAgg,
      pendingReservations,
      readyReservations,
    ] = await Promise.all([
      prisma.book.count({ where: { isDeleted: false } }),
      prisma.book.count({ where: { isDeleted: true } }),
      prisma.bookCopy.groupBy({
        by: ['availabilityStatus'],
        where: { isDeleted: false },
        _count: { _all: true },
      }),
      prisma.bookCopy.count({ where: { isDeleted: true } }),
      prisma.user.groupBy({
        by: ['role'],
        _count: { _all: true },
      }),
      prisma.user.count({ where: { status: UserStatus.LOCKED } }),
      prisma.borrowRecord.count(),
      prisma.borrowDetail.count({ where: { returnDate: null } }),
      prisma.borrowDetail.count({ where: { returnDate: null, dueDate: { lt: now } } }),
      prisma.fine.aggregate({
        where: { isPaid: false },
        _count: { _all: true },
        _sum: { amount: true },
      }),
      prisma.fine.aggregate({
        where: { isPaid: true },
        _count: { _all: true },
        _sum: { amount: true },
      }),
      prisma.reservation.count({ where: { status: ReservationStatus.PENDING } }),
      prisma.reservation.count({ where: { status: ReservationStatus.READY } }),
    ]);

    const copiesByStatus: Record<AvailabilityStatus, number> = {
      AVAILABLE: 0,
      BORROWED: 0,
      RESERVED: 0,
      LOST: 0,
      MAINTENANCE: 0,
    };
    let totalActiveCopies = 0;
    for (const row of copyStatusCounts) {
      copiesByStatus[row.availabilityStatus] = row._count._all;
      totalActiveCopies += row._count._all;
    }

    const usersByRole: Record<Role, number> = {
      STUDENT: 0,
      LECTURER: 0,
      LIBRARIAN: 0,
      MANAGER: 0,
    };
    let totalUsers = 0;
    for (const row of userRoleCounts) {
      usersByRole[row.role] = row._count._all;
      totalUsers += row._count._all;
    }

    return {
      books: {
        totalActive: totalBooks,
        softDeleted: deletedBooks,
      },
      copies: {
        totalActive: totalActiveCopies,
        softDeleted: softDeletedCopies,
        byStatus: copiesByStatus,
      },
      users: {
        total: totalUsers,
        active: totalUsers - lockedUsers,
        locked: lockedUsers,
        byRole: usersByRole,
      },
      borrows: {
        totalRecords: totalBorrowRecords,
        currentlyBorrowedCopies: activeBorrows,
        overdueCopies: overdueBorrows,
      },
      fines: {
        unpaidCount: unpaidFinesAgg._count._all,
        unpaidAmount: Number(unpaidFinesAgg._sum.amount ?? 0),
        paidCount: paidFinesAgg._count._all,
        paidAmount: Number(paidFinesAgg._sum.amount ?? 0),
      },
      reservations: {
        pending: pendingReservations,
        ready: readyReservations,
      },
      generatedAt: now.toISOString(),
    };
  },

  async getTopBooks(query: { limit?: number; from?: string; to?: string }) {
    const limit = Math.min(50, Math.max(1, Number(query.limit ?? 10)));
    const whereDetail: Prisma.BorrowDetailWhereInput = {
      copy: { book: { isDeleted: false } },
      ...((query.from || query.to) && {
        borrowRecord: {
          borrowDate: {
            ...(query.from && { gte: new Date(query.from) }),
            ...(query.to && { lte: new Date(query.to) }),
          },
        },
      }),
    };

    const details = await prisma.borrowDetail.findMany({
      where: whereDetail,
      select: {
        copy: {
          select: { bookId: true },
        },
      },
    });

    const countsByBookId = new Map<string, number>();
    for (const item of details) {
      const bookId = item.copy.bookId;
      countsByBookId.set(bookId, (countsByBookId.get(bookId) ?? 0) + 1);
    }

    const sortedBookIds = Array.from(countsByBookId.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    if (sortedBookIds.length === 0) {
      return [];
    }

    const books = await prisma.book.findMany({
      where: { id: { in: sortedBookIds.map(([bookId]) => bookId) } },
      include: {
        bookCategories: { include: { category: { select: { id: true, name: true, slug: true } } } },
        bookAuthors: { include: { author: { select: { id: true, name: true } } } },
      },
    });

    const bookMap = new Map(books.map((b) => [b.id, b]));

    return sortedBookIds
      .map(([bookId, borrowCount]) => {
        const book = bookMap.get(bookId);
        if (!book) return null;
        return {
          bookId: book.id,
          isbn: book.isbn,
          title: book.title,
          publisher: book.publisher,
          publishYear: book.publishYear,
          language: book.language,
          coverImageUrl: book.coverImageUrl,
          categories: book.bookCategories.map((bc) => bc.category),
          authors: book.bookAuthors.map((ba) => ba.author),
          borrowCount,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  },
};
