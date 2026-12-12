import api from './axiosClient'
import type { Book, PaginatedResult } from '../types'

export interface BookFilters {
  keyword?: string
  categoryId?: string
  authorId?: string
  publishYear?: number
  availableOnly?: boolean
  language?: string
  sortBy?: 'title' | 'publishYear' | 'createdAt'
  sortOrder?: 'asc' | 'desc'
  page?: number
  limit?: number
}

export const bookApi = {
  async list(params: BookFilters = {}): Promise<PaginatedResult<Book>> {
    const response = await api.get<PaginatedResult<Book>>('/books', { params })
    return response.data
  },
  async get(id: string): Promise<Book> {
    const response = await api.get<Book>(`/books/${id}`)
    return response.data
  },
  async create(input: Record<string, unknown>): Promise<Book> {
    const response = await api.post<Book>('/books', input)
    return response.data
  },
  async update(id: string, input: Record<string, unknown>): Promise<Book> {
    const response = await api.put<Book>(`/books/${id}`, input)
    return response.data
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/books/${id}`)
  },
  async uploadCover(id: string, file: File): Promise<string> {
    const formData = new FormData()
    formData.append('cover', file)
    const response = await api.post<{ coverImageUrl: string }>(`/books/${id}/cover`, formData)
    return response.data.coverImageUrl
  },
}
