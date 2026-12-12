import { AvailabilityStatus, Prisma, ReservationStatus, Role, UserStatus } from '@prisma/client';
import { prisma } from '../../database/prisma.client';

export const ReportService = {
  /**
   * Aggregates system-wide KPIs (books, copies, active users, borrows, fines, and reservations)
   * in parallel for the manager reporting dashboard.
   */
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
        where: { isDeleted: false },
        _count: { _all: true },
      }),
      prisma.user.count({ where: { isDeleted: false, status: UserStatus.LOCKED } }),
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

  /**
   * Ranks the most borrowed active books within an optional date window using SQL-level aggregation.
   */
  async getTopBooks(query: { limit?: number; from?: Date | string; to?: Date | string }) {
    const limit = Math.min(50, Math.max(1, Number(query.limit ?? 10)));
    const fromDate = query.from ? (query.from instanceof Date ? query.from : new Date(query.from)) : undefined;
    const toDate = query.to ? (query.to instanceof Date ? query.to : new Date(query.to)) : undefined;

    // Aggregate borrow counts directly in PostgreSQL using parameterized Prisma.sql fragments.
    const conditions: Prisma.Sql[] = [Prisma.sql`b.is_deleted = FALSE`];
    if (fromDate) conditions.push(Prisma.sql`br.borrow_date >= ${fromDate}`);
    if (toDate) conditions.push(Prisma.sql`br.borrow_date <= ${toDate}`);
    const whereClause = Prisma.join(conditions, ' AND ');

    const topRows = await prisma.$queryRaw<Array<{ book_id: string; borrow_count: bigint }>>(Prisma.sql`
      SELECT c.book_id, COUNT(*)::bigint AS borrow_count
      FROM borrow_details bd
      JOIN book_copies c ON c.copy_id = bd.copy_id
      JOIN books b ON b.book_id = c.book_id
      JOIN borrow_records br ON br.borrow_record_id = bd.borrow_record_id
      WHERE ${whereClause}
      GROUP BY c.book_id
      ORDER BY borrow_count DESC
      LIMIT ${limit}
    `);

    const sortedBookIds: Array<[string, number]> = topRows.map((row) => [
      row.book_id,
      Number(row.borrow_count),
    ]);

    if (sortedBookIds.length === 0) {
      return [];
    }

    const books = await prisma.book.findMany({
      where: { id: { in: sortedBookIds.map(([bookId]) => bookId) }, isDeleted: false },
      include: {
        bookCategories: {
          where: { category: { isDeleted: false } },
          include: { category: { select: { id: true, name: true, slug: true } } },
        },
        bookAuthors: {
          where: { author: { isDeleted: false } },
          include: { author: { select: { id: true, name: true } } },
        },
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
