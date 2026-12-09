import prisma from '../../config/prisma';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { CreateBookDto, UpdateBookDto } from './book.dto';
import * as bookRepository from './book.repository';
import type { FindAllBooksParams } from './book.repository';

export type { FindAllBooksParams } from './book.repository';

export async function getAll(params: FindAllBooksParams) {
  return bookRepository.findAll(params);
}

export async function getById(id: string) {
  const book = await bookRepository.findById(id);
  if (!book) throw new AppError(404, ErrorCode.BOOK_NOT_FOUND, 'Book not found');
  return book;
}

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

export async function deleteBook(id: string, deletedById?: string) {
  await getById(id);
  return bookRepository.softDelete(id, deletedById);
}

