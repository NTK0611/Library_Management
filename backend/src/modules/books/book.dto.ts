export type CreateBookDto = {
  isbn: string;
  title: string;
  description?: string;
  publisher?: string;
  publishYear?: number;
  language?: string;
  pages?: number;
  categoryIds: string[];
  authorIds: string[];
};

export type UpdateBookDto = Partial<CreateBookDto>;

