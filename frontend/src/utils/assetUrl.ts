import { API_BASE_URL } from '../api/axiosClient'

export function getAssetUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined
  if (/^https?:\/\//i.test(path)) return path
  if (import.meta.env.DEV && path.startsWith('/uploads/')) return path
  const apiUrl = new URL(API_BASE_URL, window.location.origin)
  return new URL(path, apiUrl.origin).toString()
}
