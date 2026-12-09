import api from './axiosClient'
import type { ApiResponse, BookCopy } from '../types'

export const copyApi = {
  async list(params: Record<string, string | undefined> = {}): Promise<BookCopy[]> {
    const response = await api.get<ApiResponse<BookCopy[]> & { items?: BookCopy[] }>('/copies', { params })
    return response.data.items ?? response.data.data
  },
  async getByBarcode(barcode: string): Promise<BookCopy> {
    const response = await api.get<ApiResponse<BookCopy>>(`/copies/barcode/${encodeURIComponent(barcode)}`)
    return response.data.data
  },
  async create(input: { bookId: string; barcode: string; shelfLocation?: string }): Promise<BookCopy> {
    const response = await api.post<ApiResponse<BookCopy>>('/copies', input)
    return response.data.data
  },
  async update(id: string, input: Partial<BookCopy>): Promise<BookCopy> {
    const response = await api.patch<ApiResponse<BookCopy>>(`/copies/${id}`, input)
    return response.data.data
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/copies/${id}`)
  },
}
