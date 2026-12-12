import path from 'node:path';
import { parse } from 'csv-parse/sync';
import ExcelJS from 'exceljs';
import { AvailabilityStatus, ConditionStatus } from '@prisma/client';
import { prisma } from '../../database/prisma.client';
import { AppError } from '../../common/errors/app-error';
import { ErrorCode } from '../../common/errors/error-code';
import { slugifyVietnamese } from '../categories/category.service';
import { AuditService } from '../audit-logs/audit.service';

export type ParsedImportRow = {
  rowNumber: number;
  isbn: string;
  title: string;
  categories: string[];
  authors: string[];
  publishYear?: number;
  language: string;
  publisher?: string;
  barcode: string;
  shelfLocation?: string;
};

export type ImportRowError = {
  rowNumber: number;
  barcode?: string;
  isbn?: string;
  messages: string[];
};

const TEMPLATE_HEADERS = [
  'isbn',
  'title',
  'categories',
  'authors',
  'publish_year',
  'language',
  'publisher',
  'barcode',
  'shelf_location',
];

const TEMPLATE_SAMPLE_ROWS = [
  [
    '9780135957059',
    'The Pragmatic Programmer (20th Anniversary Edition)',
    'Khoa học máy tính; Kỹ thuật phần mềm',
    'David Thomas; Andrew Hunt',
    2019,
    'Tiếng Anh',
    'Addison-Wesley',
    'LIB-9001',
    'A-01-1',
  ],
  [
    '9786041234567',
    'Thiết Kế Hệ Thống Phần Mềm Hiện Đại',
    'Kỹ thuật phần mềm; Quản trị dự án',
    'Nguyễn Văn A',
    2024,
    'Tiếng Việt',
    'NXB Khoa học và Kỹ thuật',
    'LIB-9002',
    'B-02-3',
  ],
];

const normalizeKey = (raw: string): string => raw.trim().toLowerCase().replace(/\s+/g, '_');

async function extractRawRows(file: Express.Multer.File): Promise<Array<Record<string, string>>> {
  const ext = path.extname(file.originalname).toLowerCase();

  if (ext === '.csv') {
    const content = file.buffer.toString('utf-8').replace(/^\uFEFF/, '');
    try {
      const records = parse(content, {
        columns: (headers: string[]) => headers.map(normalizeKey),
        skip_empty_lines: true,
        trim: true,
      }) as Array<Record<string, string>>;
      return records;
    } catch {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Unable to parse CSV file. Check formatting and encoding (UTF-8)');
    }
  }

  if (ext === '.xlsx') {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(file.buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
    } catch {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Unable to read Excel (.xlsx) file. Verify it is a valid workbook');
    }
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Excel workbook does not contain any worksheet');
    }

    const headers: string[] = [];
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
      headers[colNumber] = normalizeKey(String(cell.value ?? ''));
    });

    const rows: Array<Record<string, string>> = [];
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const obj: Record<string, string> = {};
      let hasAnyValue = false;
      row.eachCell((cell, colNumber) => {
        const key = headers[colNumber];
        if (!key) return;
        const val = cell.text !== undefined ? cell.text.trim() : String(cell.value ?? '').trim();
        if (val) hasAnyValue = true;
        obj[key] = val;
      });
      if (hasAnyValue) rows.push(obj);
    });
    return rows;
  }

  throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Unsupported file format');
}

export const ImportService = {
  /**
   * Generates a downloadable CSV or Excel (.xlsx) template populated with sample rows.
   */
  async generateTemplate(format: 'csv' | 'xlsx'): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    if (format === 'csv') {
      const escapeCsv = (value: unknown): string => {
        const s = String(value ?? '');
        return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const lines = [
        TEMPLATE_HEADERS.join(','),
        ...TEMPLATE_SAMPLE_ROWS.map((row) => row.map(escapeCsv).join(',')),
      ];
      const csvContent = `\uFEFF${lines.join('\r\n')}\r\n`;
      return {
        buffer: Buffer.from(csvContent, 'utf-8'),
        mimeType: 'text/csv; charset=utf-8',
        filename: 'library-books-import-template.csv',
      };
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('BooksImport');
    sheet.addRow(TEMPLATE_HEADERS);
    sheet.getRow(1).font = { bold: true };
    for (const row of TEMPLATE_SAMPLE_ROWS) {
      sheet.addRow(row);
    }
    sheet.columns.forEach((col) => {
      col.width = 24;
    });
    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return {
      buffer: Buffer.from(arrayBuffer),
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: 'library-books-import-template.xlsx',
    };
  },

  /**
   * Parses, validates, and optionally persists a bulk book/copy import spreadsheet.
   * When `options.dryRun` is true, returns row-level validation errors and a preview without writing to the database.
   */
  async importBooks(
    file: Express.Multer.File,
    options: { dryRun: boolean; actorUserId: string; ipAddress?: string },
  ) {
    const rawRows = await extractRawRows(file);
    if (rawRows.length === 0) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Uploaded file contains no data rows');
    }

    const validRows: ParsedImportRow[] = [];
    const errors: ImportRowError[] = [];
    const seenBarcodesInFile = new Set<string>();
    const currentYear = new Date().getFullYear() + 1;

    rawRows.forEach((raw, idx) => {
      const rowNumber = idx + 2; // Row 1 is header
      const messages: string[] = [];

      const isbn = (raw.isbn ?? '').trim();
      const title = (raw.title ?? '').trim();
      const barcode = (raw.barcode ?? '').trim();
      const categories = (raw.categories ?? '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      const authors = (raw.authors ?? '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      const language = (raw.language ?? '').trim() || 'Tiếng Việt';
      const publisher = (raw.publisher ?? '').trim() || undefined;
      const shelfLocation = (raw.shelf_location ?? '').trim() || undefined;

      let publishYear: number | undefined;
      if (raw.publish_year && raw.publish_year.trim() !== '') {
        const parsedYear = Number(raw.publish_year.trim());
        if (!Number.isInteger(parsedYear) || parsedYear < 1400 || parsedYear > currentYear) {
          messages.push(`Invalid publish_year "${raw.publish_year}"`);
        } else {
          publishYear = parsedYear;
        }
      }

      if (!isbn || isbn.length > 20) messages.push('isbn is required (max 20 chars)');
      if (!title || title.length > 255) messages.push('title is required (max 255 chars)');
      if (language.length > 50) messages.push('language must be at most 50 chars');
      if (publisher && publisher.length > 150) messages.push('publisher must be at most 150 chars');
      if (shelfLocation && shelfLocation.length > 50) messages.push('shelf_location must be at most 50 chars');
      if (categories.length === 0) {
        messages.push('At least 1 category is required (separate multiple with ";")');
      } else {
        if (categories.some((cat) => cat.length > 100)) {
          messages.push('Each category name must be at most 100 chars');
        }
        if (categories.some((cat) => !slugifyVietnamese(cat))) {
          messages.push('Each category name must contain alphanumeric characters');
        }
      }
      if (authors.length === 0) {
        messages.push('At least 1 author is required (separate multiple with ";")');
      } else if (authors.some((author) => author.length > 150)) {
        messages.push('Each author name must be at most 150 chars');
      }
      if (!barcode || barcode.length > 50) messages.push('barcode is required (max 50 chars)');

      if (barcode) {
        if (seenBarcodesInFile.has(barcode)) {
          messages.push(`Duplicate barcode "${barcode}" inside the uploaded file`);
        } else {
          seenBarcodesInFile.add(barcode);
        }
      }

      if (messages.length > 0) {
        errors.push({ rowNumber, isbn: isbn || undefined, barcode: barcode || undefined, messages });
      } else {
        validRows.push({
          rowNumber,
          isbn,
          title,
          categories,
          authors,
          publishYear,
          language,
          publisher,
          barcode,
          shelfLocation,
        });
      }
    });

    // Check existing active barcodes in DB (partial unique index WHERE is_deleted = false)
    if (validRows.length > 0) {
      const existingCopies = await prisma.bookCopy.findMany({
        where: { isDeleted: false, barcode: { in: validRows.map((r) => r.barcode) } },
        select: { barcode: true },
      });
      const existingBarcodeSet = new Set(existingCopies.map((c) => c.barcode));

      for (let i = validRows.length - 1; i >= 0; i--) {
        const row = validRows[i];
        if (existingBarcodeSet.has(row.barcode)) {
          errors.push({
            rowNumber: row.rowNumber,
            isbn: row.isbn,
            barcode: row.barcode,
            messages: [`Barcode "${row.barcode}" already exists in database`],
          });
          validRows.splice(i, 1);
        }
      }
    }

    errors.sort((a, b) => a.rowNumber - b.rowNumber);

    if (options.dryRun) {
      return {
        dryRun: true,
        totalRows: rawRows.length,
        validCount: validRows.length,
        errorCount: errors.length,
        errors,
        preview: validRows.slice(0, 20),
      };
    }

    if (errors.length > 0) {
      return {
        dryRun: false,
        imported: false,
        totalRows: rawRows.length,
        validCount: validRows.length,
        errorCount: errors.length,
        errors,
        message: 'Import aborted because some rows failed validation. Fix errors or run with ?dryRun=true first.',
      };
    }

    // Persist all valid rows atomically inside a transaction
    const stats = await prisma.$transaction(async (tx) => {
      let createdBooks = 0;
      let existingBooksMatched = 0;
      let createdCopies = 0;

      for (const r of validRows) {
        // 1. Upsert all active categories (separated by ';')
        const categoryIds: string[] = [];
        for (const catName of r.categories) {
          const slug = slugifyVietnamese(catName);
          const existingCat = await tx.category.findFirst({
            where: {
              isDeleted: false,
              OR: [{ name: { equals: catName, mode: 'insensitive' } }, { slug }],
            },
          });
          const cat =
            existingCat ??
            (await tx.category.create({
              data: { name: catName, slug },
            }));
          categoryIds.push(cat.id);
        }

        // 2. Upsert all active authors (separated by ';')
        const authorIds: string[] = [];
        for (const authorName of r.authors) {
          const existingAuthor = await tx.author.findFirst({
            where: { isDeleted: false, name: { equals: authorName, mode: 'insensitive' } },
          });
          const author = existingAuthor ?? (await tx.author.create({ data: { name: authorName } }));
          authorIds.push(author.id);
        }

        // 3. Find or create active Book by ISBN (partial unique index WHERE is_deleted = false)
        let book = await tx.book.findFirst({ where: { isbn: r.isbn, isDeleted: false } });
        if (!book) {
          book = await tx.book.create({
            data: {
              isbn: r.isbn,
              title: r.title,
              publisher: r.publisher,
              publishYear: r.publishYear,
              language: r.language,
              bookCategories: {
                create: Array.from(new Set(categoryIds)).map((categoryId) => ({ categoryId })),
              },
              bookAuthors: {
                create: Array.from(new Set(authorIds)).map((authorId) => ({ authorId })),
              },
            },
          });
          createdBooks += 1;
        } else {
          existingBooksMatched += 1;
          await tx.bookCategory.createMany({
            data: Array.from(new Set(categoryIds)).map((categoryId) => ({ bookId: book!.id, categoryId })),
            skipDuplicates: true,
          });
          await tx.bookAuthor.createMany({
            data: Array.from(new Set(authorIds)).map((authorId) => ({ bookId: book!.id, authorId })),
            skipDuplicates: true,
          });
        }

        // 4. Create BookCopy
        await tx.bookCopy.create({
          data: {
            bookId: book.id,
            barcode: r.barcode,
            shelfLocation: r.shelfLocation,
            availabilityStatus: AvailabilityStatus.AVAILABLE,
            conditionStatus: ConditionStatus.GOOD,
          },
        });
        createdCopies += 1;
      }

      await AuditService.log(options.actorUserId, 'IMPORT_BOOKS', 'BOOK_IMPORT', file.originalname.slice(0, 100), tx, {
        details: {
          filename: file.originalname,
          totalRows: validRows.length,
          createdBooks,
          existingBooksMatched,
          createdCopies,
        },
        ipAddress: options.ipAddress,
      });

      return { createdBooks, existingBooksMatched, createdCopies };
    }, { maxWait: 10_000, timeout: 60_000 });

    return {
      dryRun: false,
      imported: true,
      totalRows: rawRows.length,
      errorCount: 0,
      ...stats,
    };
  },
};
