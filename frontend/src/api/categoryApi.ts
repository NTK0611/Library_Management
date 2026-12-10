import api from './axiosClient'
import type { ApiResponse, Category } from '../types'
export const categoryApi = {
  async list() { const res = await api.get<ApiResponse<Category[]>>('/categories'); return res.data.data },
  async create(input: { name: string; description?: string }) { const res = await api.post<ApiResponse<Category>>('/categories', input); return res.data.data },
  async update(id: string, input: { name: string; description?: string | null }) { const res = await api.put<ApiResponse<Category>>(`/categories/${id}`, input); return res.data.data },
  async remove(id: string) { await api.delete(`/categories/${id}`) },
}
