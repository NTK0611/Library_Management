import { AvailabilityStatus, ConditionStatus, Prisma } from '@prisma/client';
import { prisma } from '../../database/prisma.client';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { AuditService } from '../audit-logs/audit.service';

export type CopyListQuery = {
  bookId?: string;
  availabilityStatus?: AvailabilityStatus;
  conditionStatus?: ConditionStatus;
  keyword?: string;
  includeDeleted?: boolean;
  page?: number;
  limit?: number;
};

export const CopyService = {
  async list(query: CopyListQuery) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));

    const where: Prisma.BookCopyWhereInput = {
      ...(!query.includeDeleted && { isDeleted: false }),
      ...(query.bookId && { bookId: query.bookId }),
      ...(query.availabilityStatus && { availabilityStatus: query.availabilityStatus }),
      ...(query.conditionStatus && { conditionStatus: query.conditionStatus }),
      ...(query.keyword && {
        OR: [
          { barcode: { contains: query.keyword, mode: 'insensitive' } },
          { shelfLocation: { contains: query.keyword, mode: 'insensitive' } },
          { book: { title: { contains: query.keyword, mode: 'insensitive' } } },
          { book: { isbn: { contains: query.keyword, mode: 'insensitive' } } },
        ],
      }),
    };

    const [items, total] = await Promise.all([
      prisma.bookCopy.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          book: {
            select: { id: true, isbn: true, title: true, coverImageUrl: true, isDeleted: true },
          },
        },
      }),
      prisma.bookCopy.count({ where }),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getById(id: string) {
    const copy = await prisma.bookCopy.findUnique({
      where: { id },
      include: {
        book: {
          include: {
            bookCategories: { where: { category: { isDeleted: false } }, include: { category: true } },
            bookAuthors: { where: { author: { isDeleted: false } }, include: { author: true } },
          },
        },
      },
    });
    if (!copy || copy.isDeleted) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'Book copy not found');
    }
    return copy;
  },

  /**
   * Looks up an active physical book copy by barcode for USB or camera scanner workflows.
   */
  async findByBarcode(code: string) {
    const barcode = code.trim();
    const copy = await prisma.bookCopy.findFirst({
      where: { barcode, isDeleted: false },
      include: {
        book: {
          include: {
            bookCategories: { where: { category: { isDeleted: false } }, include: { category: true } },
            bookAuthors: { where: { author: { isDeleted: false } }, include: { author: true } },
          },
        },
        borrowDetails: {
          where: { returnDate: null },
          take: 1,
          include: {
            borrowRecord: {
              include: {
                borrower: { select: { id: true, fullName: true, email: true, role: true, studentOrStaffCode: true } },
              },
            },
          },
        },
        reservations: {
          where: { status: 'READY' },
          take: 1,
          include: {
            user: { select: { id: true, fullName: true, email: true, role: true } },
          },
        },
      },
    });

    if (!copy || copy.isDeleted) {
      throw new AppError(404, ErrorCode.NOT_FOUND, `Book copy with barcode "${barcode}" not found`);
    }

    return {
      id: copy.id,
      barcode: copy.barcode,
      shelfLocation: copy.shelfLocation,
      availabilityStatus: copy.availabilityStatus,
      conditionStatus: copy.conditionStatus,
      notes: copy.notes,
      acquiredAt: copy.acquiredAt,
      book: {
        id: copy.book.id,
        isbn: copy.book.isbn,
        title: copy.book.title,
        publisher: copy.book.publisher,
        publishYear: copy.book.publishYear,
        language: copy.book.language,
        coverImageUrl: copy.book.coverImageUrl,
        categories: copy.book.bookCategories.map((bc) => bc.category),
        authors: copy.book.bookAuthors.map((ba) => ba.author),
      },
      activeBorrow: copy.borrowDetails[0] ?? null,
      readyReservation: copy.reservations[0] ?? null,
    };
  },

  async create(
    dto: {
      bookId: string;
      barcode: string;
      shelfLocation?: string;
      conditionStatus?: ConditionStatus;
      notes?: string;
    },
    actorUserId: string,
    ipAddress?: string,
  ) {
    const book = await prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book || book.isDeleted) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'Book not found');
    }

    const existingBarcode = await prisma.bookCopy.findFirst({
      where: { barcode: dto.barcode, isDeleted: false },
    });
    if (existingBarcode) {
      throw new AppError(409, ErrorCode.CONFLICT, `Barcode "${dto.barcode}" already exists`);
    }

    return prisma.$transaction(async (tx) => {
      const created = await tx.bookCopy.create({
        data: {
          bookId: dto.bookId,
          barcode: dto.barcode,
          shelfLocation: dto.shelfLocation,
          conditionStatus: dto.conditionStatus ?? ConditionStatus.GOOD,
          availabilityStatus:
            dto.conditionStatus === ConditionStatus.LOST
              ? AvailabilityStatus.LOST
              : dto.conditionStatus === ConditionStatus.DAMAGED
                ? AvailabilityStatus.MAINTENANCE
                : AvailabilityStatus.AVAILABLE,
          notes: dto.notes,
        },
        include: {
          book: { select: { id: true, isbn: true, title: true } },
        },
      });

      await AuditService.log(actorUserId, 'CREATE_COPY', 'BOOK_COPY', created.id, tx, {
        details: { bookId: created.bookId, barcode: created.barcode },
        ipAddress,
      });

      return created;
    });
  },

  async update(
    id: string,
    dto: {
      shelfLocation?: string | null;
      availabilityStatus?: AvailabilityStatus;
      conditionStatus?: ConditionStatus;
      notes?: string | null;
    },
    actorUserId: string,
    ipAddress?: string,
  ) {
    const existing = await prisma.bookCopy.findUnique({ where: { id } });
    if (!existing || existing.isDeleted) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'Book copy not found');
    }

    if (
      dto.availabilityStatus !== undefined &&
      dto.availabilityStatus !== existing.availabilityStatus
    ) {
      if (
        existing.availabilityStatus === AvailabilityStatus.BORROWED ||
        existing.availabilityStatus === AvailabilityStatus.RESERVED
      ) {
        throw new AppError(
          409,
          ErrorCode.CONFLICT,
          `Cannot manually change availabilityStatus while copy is ${existing.availabilityStatus}. Use the borrow/return or reservation workflow instead.`,
        );
      }
      if (
        dto.availabilityStatus === AvailabilityStatus.BORROWED ||
        dto.availabilityStatus === AvailabilityStatus.RESERVED
      ) {
        throw new AppError(
          400,
          ErrorCode.VALIDATION_ERROR,
          `Cannot manually set availabilityStatus to ${dto.availabilityStatus}. Use the borrow or reservation workflow instead.`,
        );
      }
    }

    const nextAvailability = dto.availabilityStatus ?? existing.availabilityStatus;
    const nextCondition = dto.conditionStatus ?? existing.conditionStatus;
    if (
      nextAvailability === AvailabilityStatus.AVAILABLE &&
      nextCondition !== ConditionStatus.GOOD
    ) {
      throw new AppError(
        400,
        ErrorCode.VALIDATION_ERROR,
        `A copy with conditionStatus ${nextCondition} cannot be marked AVAILABLE`,
      );
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.bookCopy.update({
        where: { id },
        data: {
          ...(dto.shelfLocation !== undefined && { shelfLocation: dto.shelfLocation }),
          ...(dto.availabilityStatus !== undefined && { availabilityStatus: dto.availabilityStatus }),
          ...(dto.conditionStatus !== undefined && { conditionStatus: dto.conditionStatus }),
          ...(dto.notes !== undefined && { notes: dto.notes }),
        },
      });

      await AuditService.log(actorUserId, 'UPDATE_COPY', 'BOOK_COPY', updated.id, tx, {
        details: {
          previous: { availabilityStatus: existing.availabilityStatus, conditionStatus: existing.conditionStatus },
          next: dto,
        },
        ipAddress,
      });

      return updated;
    });
  },

  /**
   * Deletes a book copy (soft-delete when borrow/reservation history exists, hard-delete otherwise).
   * Rejects with 409 CONFLICT if the copy is currently BORROWED or RESERVED.
   */
  async remove(id: string, actorUserId: string, ipAddress?: string) {
    const existing = await prisma.bookCopy.findUnique({
      where: { id },
      include: {
        _count: { select: { borrowDetails: true, reservations: true } },
      },
    });
    if (!existing || existing.isDeleted) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'Book copy not found');
    }

    if (
      existing.availabilityStatus === AvailabilityStatus.BORROWED ||
      existing.availabilityStatus === AvailabilityStatus.RESERVED
    ) {
      throw new AppError(
        409,
        ErrorCode.CONFLICT,
        `Cannot delete copy "${existing.barcode}" while its status is ${existing.availabilityStatus}`,
      );
    }

    const hasHistory = existing._count.borrowDetails > 0 || existing._count.reservations > 0;

    return prisma.$transaction(async (tx) => {
      if (hasHistory) {
        const softDeleted = await tx.bookCopy.update({
          where: { id },
          data: { isDeleted: true, deletedAt: new Date(), deletedById: actorUserId },
        });
        await AuditService.log(actorUserId, 'SOFT_DELETE_COPY', 'BOOK_COPY', id, tx, {
          details: { barcode: existing.barcode, mode: 'SOFT_DELETE' },
          ipAddress,
        });
        return { id: softDeleted.id, barcode: softDeleted.barcode, softDeleted: true };
      }

      await tx.bookCopy.delete({ where: { id } });
      await AuditService.log(actorUserId, 'DELETE_COPY', 'BOOK_COPY', id, tx, {
        details: { barcode: existing.barcode, mode: 'HARD_DELETE' },
        ipAddress,
      });
      return { id, barcode: existing.barcode, softDeleted: false, deleted: true };
    });
  },
};
