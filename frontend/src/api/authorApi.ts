import api from './axiosClient'
import type { ApiResponse, Author } from '../types'
export const authorApi = {
  async list() { const res = await api.get<ApiResponse<Author[]>>('/authors'); return res.data.data },
  async create(input: Partial<Author>) { const res = await api.post<ApiResponse<Author>>('/authors', input); return res.data.data },
  async update(id: string, input: Partial<Author>) { const res = await api.put<ApiResponse<Author>>(`/authors/${id}`, input); return res.data.data },
  async remove(id: string) { await api.delete(`/authors/${id}`) },
}
