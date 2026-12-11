import api from './axiosClient';
import type { LoginInput, RegisterInput, AuthData } from '../types';

export const authApi = {
    async login(input: LoginInput): Promise<AuthData> {
        const res = await api.post<AuthData>('/auth/login', input);
        return res.data;
    },

    async register(input: RegisterInput): Promise<AuthData> {
        const res = await api.post<AuthData>('/auth/register', input);
        return res.data;
    },
};