import { Prisma } from '@prisma/client';
import { prisma } from '../../database/prisma.client';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { AuditService } from '../audit-logs/audit.service';

export const slugifyVietnamese = (input: string): string =>
  input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const CategoryService = {
  async list(keyword?: string) {
    const where: Prisma.CategoryWhereInput = keyword
      ? {
          OR: [
            { name: { contains: keyword, mode: 'insensitive' } },
            { slug: { contains: keyword, mode: 'insensitive' } },
          ],
        }
      : {};

    const categories = await prisma.category.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            bookCategories: { where: { book: { isDeleted: false } } },
          },
        },
      },
    });

    return categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      bookCount: c._count.bookCategories,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }));
  },

  async getById(id: string) {
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: { select: { bookCategories: true } },
      },
    });
    if (!category) throw new AppError(404, ErrorCode.NOT_FOUND, 'Category not found');
    return {
      ...category,
      bookCount: category._count.bookCategories,
    };
  },

  async create(
    dto: { name: string; slug?: string; description?: string },
    actorUserId: string,
    ipAddress?: string,
  ) {
    const slug = dto.slug ? slugifyVietnamese(dto.slug) : slugifyVietnamese(dto.name);
    const conflict = await prisma.category.findFirst({
      where: { OR: [{ name: { equals: dto.name, mode: 'insensitive' } }, { slug }] },
    });
    if (conflict) {
      throw new AppError(409, ErrorCode.CONFLICT, 'Category name or slug already exists');
    }

    return prisma.$transaction(async (tx) => {
      const created = await tx.category.create({
        data: { name: dto.name, slug, description: dto.description },
      });
      await AuditService.log(actorUserId, 'CREATE_CATEGORY', 'CATEGORY', created.id, tx, {
        details: { name: created.name, slug: created.slug },
        ipAddress,
      });
      return created;
    });
  },

  async update(
    id: string,
    dto: { name?: string; slug?: string; description?: string | null },
    actorUserId: string,
    ipAddress?: string,
  ) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, ErrorCode.NOT_FOUND, 'Category not found');

    const nextSlug = dto.slug
      ? slugifyVietnamese(dto.slug)
      : dto.name
        ? slugifyVietnamese(dto.name)
        : undefined;

    if (dto.name || nextSlug) {
      const conflict = await prisma.category.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(dto.name ? [{ name: { equals: dto.name, mode: 'insensitive' as const } }] : []),
            ...(nextSlug ? [{ slug: nextSlug }] : []),
          ],
        },
      });
      if (conflict) {
        throw new AppError(409, ErrorCode.CONFLICT, 'Category name or slug already exists');
      }
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.category.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(nextSlug !== undefined && { slug: nextSlug }),
          ...(dto.description !== undefined && { description: dto.description }),
        },
      });
      await AuditService.log(actorUserId, 'UPDATE_CATEGORY', 'CATEGORY', updated.id, tx, {
        details: dto,
        ipAddress,
      });
      return updated;
    });
  },

  /**
   * Kiểm tra bảng book_categories trước khi xóa — trả về 409 CONFLICT nếu vẫn còn sách liên kết
   */
  async remove(id: string, actorUserId: string, ipAddress?: string) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, ErrorCode.NOT_FOUND, 'Category not found');

    const linkedBooksCount = await prisma.bookCategory.count({
      where: { categoryId: id },
    });
    if (linkedBooksCount > 0) {
      throw new AppError(
        409,
        ErrorCode.CONFLICT,
        `Cannot delete category "${existing.name}" because it is still linked to ${linkedBooksCount} book(s) in book_categories`,
      );
    }

    return prisma.$transaction(async (tx) => {
      await tx.category.delete({ where: { id } });
      await AuditService.log(actorUserId, 'DELETE_CATEGORY', 'CATEGORY', id, tx, {
        details: { name: existing.name },
        ipAddress,
      });
      return { id, deleted: true };
    });
  },
};
