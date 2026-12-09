import api from './axiosClient'
import type { BorrowRecord, PaginatedResult } from '../types'

export const borrowApi = {
  async listMine(params: { page?: number; limit?: number; status?: string } = {}): Promise<PaginatedResult<BorrowRecord>> {
    const response = await api.get<PaginatedResult<BorrowRecord>>('/borrow-records/me', { params })
    return response.data
  },
  async list(params: { page?: number; limit?: number; borrowerId?: string; status?: string } = {}): Promise<PaginatedResult<BorrowRecord>> {
    const response = await api.get<PaginatedResult<BorrowRecord>>('/borrow-records', { params })
    return response.data
  },
  async create(input: { borrowerId: string; copyIds: string[] }): Promise<BorrowRecord> {
    const response = await api.post<BorrowRecord>('/borrow-records', input)
    return response.data
  },
  async returnRecord(id: string, details: Array<{ copyId: string; conditionStatus: 'GOOD' | 'DAMAGED' | 'LOST'; damageFineAmount?: number; lostFineAmount?: number }>): Promise<BorrowRecord> {
    const response = await api.post<BorrowRecord>(`/borrow-records/${id}/return`, { details })
    return response.data
  },
  async renew(recordId: string, detailId: string): Promise<unknown> {
    const response = await api.post(`/borrow-records/${recordId}/renew`, { detailId })
    return response.data
  },
}
