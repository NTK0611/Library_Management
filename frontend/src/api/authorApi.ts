import api from './axiosClient'
import type { ApiResponse, Author } from '../types'

export const authorApi = {
  async list(keyword = ''): Promise<Author[]> {
    const response = await api.get<ApiResponse<Author[]> & { items?: Author[] }>('/authors', {
      params: { keyword, limit: 100 },
    })
    return response.data.items ?? response.data.data
  },
  async create(input: Partial<Author>): Promise<Author> {
    const response = await api.post<ApiResponse<Author>>('/authors', input)
    return response.data.data
  },
  async update(id: string, input: Partial<Author>): Promise<Author> {
    const response = await api.put<ApiResponse<Author>>(`/authors/${id}`, input)
    return response.data.data
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/authors/${id}`)
  },
}
