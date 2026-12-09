import api from './axiosClient'
import type { ApiResponse, PaginatedResult } from '../types'

export interface AuditLog {
  id: string
  action: string
  entityType: string
  entityId?: string | null
  createdAt: string
  user?: { fullName: string; email: string } | null
  details?: unknown
}

export const auditApi = {
  async list(params: { action?: string; entityType?: string; from?: string; to?: string; page?: number; limit?: number } = {}) {
    const response = await api.get<ApiResponse<PaginatedResult<AuditLog>> & { items?: AuditLog[]; total?: number }>('/audit-logs', { params })
    return { items: response.data.items ?? response.data.data.items, total: response.data.total ?? response.data.data.total }
  },
}
