import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { CreateBookDto, UpdateBookDto } from './book.dto';

const bookInclude = {
  bookCategories: { where: { category: { isDeleted: false } }, include: { category: true } },
  bookAuthors: { where: { author: { isDeleted: false } }, include: { author: true } },
  copies: { where: { isDeleted: false } },
} satisfies Prisma.BookInclude;

export type FindAllBooksParams = {
  keyword?: string;
  categoryId?: string;
  authorId?: string;
  publishYear?: number;
  availableOnly?: boolean;
  language?: string;
  sortBy?: 'title' | 'publishYear' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page: number;
  limit: number;
};

function addCopyCounts<T extends {
  copies: Array<{ isDeleted: boolean; availabilityStatus: string }>;
}>(book: T) {
  const activeCopies = book.copies.filter((copy) => !copy.isDeleted);
  return {
    ...book,
    totalCopies: activeCopies.length,
    availableCopies: activeCopies.filter((copy) => copy.availabilityStatus === 'AVAILABLE').length,
  };
}

export async function findAll(params: FindAllBooksParams) {
  const where: Prisma.BookWhereInput = {
    isDeleted: false,
    ...(params.keyword
      ? {
          OR: [
            { title: { contains: params.keyword, mode: 'insensitive' } },
            { isbn: { contains: params.keyword, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(params.categoryId
      ? { bookCategories: { some: { categoryId: params.categoryId } } }
      : {}),
    ...(params.authorId
      ? { bookAuthors: { some: { authorId: params.authorId } } }
      : {}),
    ...(params.publishYear
      ? { publishYear: params.publishYear }
      : {}),
    ...(params.language
      ? { language: { equals: params.language, mode: 'insensitive' } }
      : {}),
    ...(params.availableOnly === true
      ? {
          copies: {
            some: {
              isDeleted: false,
              availabilityStatus: 'AVAILABLE',
              conditionStatus: 'GOOD',
            },
          },
        }
      : {}),
  };
  const sortField = params.sortBy ?? 'createdAt';
  const sortDirection = params.sortOrder ?? 'desc';
  const [items, total] = await prisma.$transaction([
    prisma.book.findMany({
      where,
      include: bookInclude,
      skip: (params.page - 1) * params.limit,
      take: params.limit,
      orderBy: { [sortField]: sortDirection },
    }),
    prisma.book.count({ where }),
  ]);
  return { items: items.map(addCopyCounts), total, page: params.page, limit: params.limit };
}

export async function findById(id: string) {
  const book = await prisma.book.findFirst({
    where: { id, isDeleted: false },
    include: bookInclude,
  });
  return book ? addCopyCounts(book) : null;
}

export async function create(dto: CreateBookDto) {
  const { categoryIds, authorIds, ...bookData } = dto;
  return prisma.$transaction(async (transaction) => {
    const book = await transaction.book.create({ data: bookData });
    await transaction.bookCategory.createMany({
      data: categoryIds.map((categoryId) => ({ bookId: book.id, categoryId })),
    });
    await transaction.bookAuthor.createMany({
      data: authorIds.map((authorId) => ({ bookId: book.id, authorId })),
    });
    return transaction.book.findUniqueOrThrow({
      where: { id: book.id },
      include: bookInclude,
    });
  });
}

export async function update(id: string, dto: UpdateBookDto) {
  const { categoryIds, authorIds, ...bookData } = dto;
  return prisma.$transaction(async (transaction) => {
    await transaction.book.update({ where: { id }, data: bookData });

    if (categoryIds !== undefined) {
      await transaction.bookCategory.deleteMany({ where: { bookId: id } });
      if (categoryIds.length > 0) {
        await transaction.bookCategory.createMany({
          data: categoryIds.map((categoryId) => ({ bookId: id, categoryId })),
        });
      }
    }

    if (authorIds !== undefined) {
      await transaction.bookAuthor.deleteMany({ where: { bookId: id } });
      if (authorIds.length > 0) {
        await transaction.bookAuthor.createMany({
          data: authorIds.map((authorId) => ({ bookId: id, authorId })),
        });
      }
    }

    return transaction.book.findUniqueOrThrow({
      where: { id },
      include: bookInclude,
    });
  });
}

export async function softDelete(id: string, deletedById?: string) {
  const activeBorrowedCopies = await prisma.bookCopy.count({
    where: { bookId: id, availabilityStatus: 'BORROWED', isDeleted: false },
  });
  if (activeBorrowedCopies > 0) {
    throw new AppError(409, ErrorCode.BOOK_UNAVAILABLE, 'Cannot delete book with active borrows');
  }

  return prisma.book.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      ...(deletedById && { deletedById }),
    },
    include: bookInclude,
  });
}

