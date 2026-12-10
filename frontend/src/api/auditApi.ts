import api from './axiosClient'
import type { ApiListResponse, PaginatedResult } from '../types'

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
  async list(params: { action?: string; entityType?: string; from?: string; to?: string; page?: number; limit?: number } = {}): Promise<PaginatedResult<AuditLog>> {
    const response = await api.get<ApiListResponse<AuditLog>>('/audit-logs', { params })
    return {
      items: response.data.items,
      total: response.data.pagination.total,
      page: response.data.pagination.page,
      limit: response.data.pagination.limit,
    }
  },
}
