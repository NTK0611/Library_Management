import api from './axiosClient'
import type { ApiResponse } from '../types'

export interface LibrarySetting {
  key: string
  value: string
  valueType: 'NUMBER' | 'STRING' | 'BOOLEAN' | 'JSON'
  description?: string | null
}

export const settingApi = {
  async list(): Promise<LibrarySetting[]> {
    const response = await api.get<ApiResponse<LibrarySetting[]>>('/settings')
    return response.data.data
  },
  async update(key: string, input: Pick<LibrarySetting, 'value' | 'valueType'>): Promise<LibrarySetting> {
    const response = await api.put<ApiResponse<LibrarySetting>>(`/settings/${encodeURIComponent(key)}`, input)
    return response.data.data
  },
}
