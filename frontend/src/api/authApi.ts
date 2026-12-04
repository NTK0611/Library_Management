import api from './axiosClient';
import type { LoginInput, RegisterInput,AuthData, ApiResponse } from '../types';

export const authApi = {
    async login(input: LoginInput): Promise<AuthData> {
        const res = await api.post<ApiResponse<AuthData>>('/auth/login', input);
        return res.data.data;
    },

    async register(input: RegisterInput): Promise<ApiResponse<void>> {
        const res = await api.post<ApiResponse<void>>('/auth/register', input);
        return res.data;
    },
};