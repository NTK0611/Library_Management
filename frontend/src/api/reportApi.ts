import api from './axiosClient'
import type { ApiResponse } from '../types'

export interface ReportSummary {
  books: {
    totalActive: number
    softDeleted: number
  }
  copies: {
    totalActive: number
    softDeleted: number
    byStatus: Record<'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'LOST' | 'MAINTENANCE', number>
  }
  users: {
    total: number
    active: number
    locked: number
    byRole: Record<'STUDENT' | 'LECTURER' | 'LIBRARIAN' | 'MANAGER', number>
  }
  borrows: {
    totalRecords: number
    currentlyBorrowedCopies: number
    overdueCopies: number
  }
  fines: {
    unpaidCount: number
    unpaidAmount: number
    paidCount: number
    paidAmount: number
  }
  reservations: {
    pending: number
    ready: number
  }
  generatedAt: string
}

export interface TopBookReport {
  bookId: string
  isbn: string
  title: string
  publisher: string | null
  publishYear: number | null
  language: string
  coverImageUrl: string | null
  categories: Array<{ id: string; name: string; slug: string }>
  authors: Array<{ id: string; name: string }>
  borrowCount: number
}

export interface TopBookFilters {
  limit?: number
  from?: string
  to?: string
}

export const reportApi = {
  async getSummary(): Promise<ReportSummary> {
    const response = await api.get<ApiResponse<ReportSummary>>('/reports/summary')
    return response.data.data
  },

  async getTopBooks(params: TopBookFilters = {}): Promise<TopBookReport[]> {
    const response = await api.get<ApiResponse<TopBookReport[]>>('/reports/top-books', { params })
    return response.data.data
  },
}