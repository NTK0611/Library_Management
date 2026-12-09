import api from './axiosClient'
import type { ApiResponse, Book } from '../types'
export const bookApi = {
  async list(params: Record<string, string | number | undefined> = {}) {
    const res = await api.get<ApiResponse<{ items: Book[]; total: number }>>('/books', { params })
    return res.data.data
  },
  async get(id: string) { const res = await api.get<ApiResponse<Book>>(`/books/${id}`); return res.data.data },
  async create(input: Record<string, unknown>) { const res = await api.post<ApiResponse<Book>>('/books', input); return res.data.data },
  async update(id: string, input: Record<string, unknown>) { const res = await api.put<ApiResponse<Book>>(`/books/${id}`, input); return res.data.data },
  async remove(id: string) { await api.delete(`/books/${id}`) },
}
