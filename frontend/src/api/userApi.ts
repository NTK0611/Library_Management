import api from './axiosClient'
import type { ApiListResponse, ApiResponse, PaginatedResult, User } from '../types'

export interface UserProfile extends User {
  phone?: string | null
  studentOrStaffCode?: string | null
  address?: string | null
  status?: 'ACTIVE' | 'LOCKED'
}

export interface ProfileUpdateInput extends Partial<UserProfile> {
  currentPassword?: string
  newPassword?: string
}

export const userApi = {
  async list(params: { keyword?: string; role?: string; status?: string; page?: number; limit?: number } = {}): Promise<PaginatedResult<UserProfile>> {
    const response = await api.get<ApiListResponse<UserProfile>>('/users', { params })
    return {
      items: response.data.items,
      total: response.data.pagination.total,
      page: response.data.pagination.page,
      limit: response.data.pagination.limit,
    }
  },
  async getProfile(): Promise<UserProfile> {
    const response = await api.get<ApiResponse<UserProfile>>('/users/me')
    return response.data.data
  },
  async updateProfile(input: ProfileUpdateInput): Promise<UserProfile> {
    const response = await api.put<ApiResponse<UserProfile>>('/users/me', input)
    return response.data.data
  },
  async updateStatus(id: string, status: 'ACTIVE' | 'LOCKED'): Promise<UserProfile> {
    const response = await api.patch<ApiResponse<UserProfile>>(`/users/${id}/status`, { status })
    return response.data.data
  },
  async create(input: { email: string; password: string; fullName: string; role: string; phone?: string; studentOrStaffCode?: string }) {
    const response = await api.post<ApiResponse<UserProfile>>('/users', input)
    return response.data.data
  },
}