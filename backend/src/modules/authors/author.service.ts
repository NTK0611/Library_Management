import { Prisma } from '@prisma/client';
import { prisma } from '../../database/prisma.client';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { AuditService } from '../audit-logs/audit.service';

export const AuthorService = {
  async list(query: { keyword?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));

    const where: Prisma.AuthorWhereInput = {
      isDeleted: false,
      ...(query.keyword
        ? {
            OR: [
              { name: { contains: query.keyword, mode: 'insensitive' } },
              { nationality: { contains: query.keyword, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [authors, total] = await Promise.all([
      prisma.author.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: {
              bookAuthors: { where: { book: { isDeleted: false } } },
            },
          },
        },
      }),
      prisma.author.count({ where }),
    ]);

    return {
      items: authors.map((a) => ({
        id: a.id,
        name: a.name,
        bio: a.bio,
        nationality: a.nationality,
        birthYear: a.birthYear,
        bookCount: a._count.bookAuthors,
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
      })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getById(id: string) {
    const author = await prisma.author.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            bookAuthors: { where: { book: { isDeleted: false } } },
          },
        },
      },
    });
    if (!author || author.isDeleted) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'Author not found');
    }
    return {
      ...author,
      bookCount: author._count.bookAuthors,
    };
  },

  async create(
    dto: { name: string; bio?: string; nationality?: string; birthYear?: number },
    actorUserId: string,
    ipAddress?: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const created = await tx.author.create({ data: dto });
      await AuditService.log(actorUserId, 'CREATE_AUTHOR', 'AUTHOR', created.id, tx, {
        details: { name: created.name },
        ipAddress,
      });
      return created;
    });
  },

  async update(
    id: string,
    dto: { name?: string; bio?: string | null; nationality?: string | null; birthYear?: number | null },
    actorUserId: string,
    ipAddress?: string,
  ) {
    const existing = await prisma.author.findUnique({ where: { id } });
    if (!existing || existing.isDeleted) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'Author not found');
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.author.update({ where: { id }, data: dto });
      await AuditService.log(actorUserId, 'UPDATE_AUTHOR', 'AUTHOR', updated.id, tx, {
        details: dto,
        ipAddress,
      });
      return updated;
    });
  },

  /**
   * Soft-deletes an author. Rejects with 409 CONFLICT if active books are still linked to them.
   */
  async remove(id: string, actorUserId: string, ipAddress?: string) {
    const existing = await prisma.author.findUnique({ where: { id } });
    if (!existing || existing.isDeleted) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'Author not found');
    }

    const linkedBooksCount = await prisma.bookAuthor.count({
      where: { authorId: id, book: { isDeleted: false } },
    });
    if (linkedBooksCount > 0) {
      throw new AppError(
        409,
        ErrorCode.CONFLICT,
        `Cannot delete author "${existing.name}" because they are still linked to ${linkedBooksCount} active book(s)`,
      );
    }

    return prisma.$transaction(async (tx) => {
      await tx.author.update({
        where: { id },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedById: actorUserId,
        },
      });
      await AuditService.log(actorUserId, 'SOFT_DELETE_AUTHOR', 'AUTHOR', id, tx, {
        details: { name: existing.name },
        ipAddress,
      });
      return { id, deleted: true, softDeleted: true };
    });
  },
};
