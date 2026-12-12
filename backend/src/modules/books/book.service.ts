import prisma from '../../config/prisma';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { CreateBookDto, UpdateBookDto } from './book.dto';
import * as bookRepository from './book.repository';
import type { FindAllBooksParams } from './book.repository';

export type { FindAllBooksParams } from './book.repository';

/**
 * Returns paginated active books matching search, filter, and sort criteria.
 */
export async function getAll(params: FindAllBooksParams) {
  return bookRepository.findAll(params);
}

/**
 * Retrieves an active book by ID, throwing 404 if missing or soft-deleted.
 */
export async function getById(id: string) {
  const book = await bookRepository.findById(id);
  if (!book) throw new AppError(404, ErrorCode.BOOK_NOT_FOUND, 'Book not found');
  return book;
}

/**
 * Creates a new book after verifying its ISBN is unique among active books.
 */
export async function create(dto: CreateBookDto) {
  const existingBook = await prisma.book.findFirst({
    where: { isbn: dto.isbn, isDeleted: false },
    select: { id: true },
  });
  if (existingBook) {
    throw new AppError(409, ErrorCode.CONFLICT, 'ISBN already exists');
  }
  return bookRepository.create(dto);
}

/**
 * Updates an existing book and enforces active-ISBN uniqueness when the ISBN changes.
 */
export async function update(id: string, dto: UpdateBookDto) {
  await getById(id);
  if (dto.isbn) {
    const existingBook = await prisma.book.findFirst({
      where: { isbn: dto.isbn, isDeleted: false, id: { not: id } },
      select: { id: true },
    });
    if (existingBook) {
      throw new AppError(409, ErrorCode.CONFLICT, 'ISBN already exists');
    }
  }
  return bookRepository.update(id, dto);
}

/**
 * Soft-deletes a book by ID while recording the acting user.
 */
export async function deleteBook(id: string, deletedById?: string) {
  await getById(id);
  return bookRepository.softDelete(id, deletedById);
}

