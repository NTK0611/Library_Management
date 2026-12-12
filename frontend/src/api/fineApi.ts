import api from './axiosClient'
import type { Fine, PaginatedResult } from '../types'

export const fineApi = {
  async listMine(params: { page?: number; limit?: number } = {}): Promise<PaginatedResult<Fine>> {
    const response = await api.get<PaginatedResult<Fine>>('/fines/me', { params })
    return response.data
  },
  async list(params: { page?: number; limit?: number; isPaid?: string; userId?: string } = {}): Promise<PaginatedResult<Fine>> {
    const response = await api.get<PaginatedResult<Fine>>('/fines', { params })
    return response.data
  },
  async pay(id: string): Promise<Fine> {
    const response = await api.patch<Fine>(`/fines/${id}/pay`)
    return response.data
  },
}
