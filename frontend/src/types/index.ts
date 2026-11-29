export type Role = 'STUDENT' | 'LECTURER' | 'LIBRARIAN' | 'MANAGER';

export interface User {
    userId: number;
    fullName: string;
    email: string;
    role: Role;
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
    token: string;
}

export interface ApiResponse<T> {
    data: T;
    message?: string;
    success: boolean;
}