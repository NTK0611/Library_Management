import api from './axiosClient'
import type { PaginatedResult, Reservation } from '../types'

export const reservationApi = {
  async listMine(params: { page?: number; limit?: number } = {}): Promise<PaginatedResult<Reservation>> {
    const response = await api.get<PaginatedResult<Reservation>>('/reservations/me', { params })
    return response.data
  },
  async create(bookId: string): Promise<Reservation> {
    const response = await api.post<Reservation>('/reservations', { bookId })
    return response.data
  },
  async cancel(id: string): Promise<Reservation> {
    const response = await api.delete<Reservation>(`/reservations/${id}`)
    return response.data
  },
}
