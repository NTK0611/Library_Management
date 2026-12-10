import api from './axiosClient'
import type { ApiListResponse, ApiResponse, BookCopy, PaginatedResult } from '../types'

export const copyApi = {
  async list(params: { bookId?: string; availabilityStatus?: string; conditionStatus?: string; keyword?: string; page?: number; limit?: number } = {}): Promise<PaginatedResult<BookCopy>> {
    const response = await api.get<ApiListResponse<BookCopy>>('/copies', { params })
    return {
      items: response.data.items,
      total: response.data.pagination.total,
      page: response.data.pagination.page,
      limit: response.data.pagination.limit,
    }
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
