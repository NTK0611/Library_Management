export type Role = 'STUDENT' | 'LECTURER' | 'LIBRARIAN' | 'MANAGER';

export interface User {
    id: string;
    userId?: string;
    fullName: string;
    email: string;
    role: Role;
}
export interface BorrowerOption extends Pick<User, 'id' | 'fullName' | 'email' | 'role'> {
    studentOrStaffCode?: string | null;
}

export interface LoginInput {
    email: string;
    password: string;
}

export interface RegisterInput extends LoginInput {
    fullName: string;
}

export interface AuthData {
    user: User;
    accessToken: string;
    refreshToken: string;
}

export interface ApiResponse<T> {
    data: T;
    message?: string;
    success: boolean;
}

export interface ApiListResponse<T> {
    success: boolean;
    items: T[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

export interface Category { id: string; name: string; slug: string; description?: string | null }
export interface Author { id: string; name: string; nationality?: string | null; birthYear?: number | null; bio?: string | null }
export interface BookCopy { id: string; bookId: string; barcode: string; shelfLocation?: string | null; availabilityStatus: 'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'LOST' | 'MAINTENANCE'; conditionStatus: 'GOOD' | 'DAMAGED' | 'LOST'; readyReservation?: { user: Pick<User, 'id' | 'fullName' | 'email' | 'role'> } | null; book?: Book }
export interface Book { id: string; isbn: string; title: string; description?: string | null; publisher?: string | null; publishYear?: number | null; language: string; pages?: number | null; coverImageUrl?: string | null; bookCategories?: Array<{ category: Category }>; bookAuthors?: Array<{ author: Author }>; copies?: BookCopy[]; totalCopies?: number; availableCopies?: number }
export interface BorrowDetail { id: string; copyId: string; dueDate: string; returnDate?: string | null; status: 'BORROWED' | 'RETURNED' | 'OVERDUE' | 'LOST'; copy: BookCopy }
export interface BorrowRecord { id: string; borrowDate: string; borrower: User; details: BorrowDetail[] }
export interface Fine { id: string; amount: string | number; reason: string; description?: string | null; isPaid: boolean; createdAt: string; user?: User }
export interface Reservation { id: string; status: string; reservedAt: string; queuePosition?: number; book: Book }
export interface PaginatedResult<T> { items: T[]; total: number; page: number; limit: number }