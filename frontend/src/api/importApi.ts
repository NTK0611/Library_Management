import api from './axiosClient'

export type ImportTemplateFormat = 'csv' | 'xlsx'

export interface ImportRowError {
  rowNumber: number
  barcode?: string
  isbn?: string
  messages: string[]
}

export interface ImportPreviewRow {
  rowNumber: number
  isbn: string
  title: string
  categories: string[]
  authors: string[]
  publishYear?: number
  language: string
  publisher?: string
  barcode: string
  shelfLocation?: string
}

export interface ImportValidationResult {
  success: boolean
  dryRun: true
  totalRows: number
  validCount: number
  errorCount: number
  errors: ImportRowError[]
  preview: ImportPreviewRow[]
}

export interface ImportBooksResult {
  success: boolean
  dryRun: false
  imported: boolean
  totalRows: number
  errorCount: number
  createdBooks?: number
  existingBooksMatched?: number
  createdCopies?: number
  errors?: ImportRowError[]
  message?: string
}

async function upload(file: File, dryRun: boolean) {
  const formData = new FormData()
  formData.append('file', file)
  const response = await api.post<ImportValidationResult | ImportBooksResult>(
    '/imports/books',
    formData,
    { params: dryRun ? { dryRun: true } : undefined },
  )
  return response.data
}

export const importApi = {
  async getTemplate(format: ImportTemplateFormat): Promise<Blob> {
    const response = await api.get<Blob>('/imports/template', {
      params: { format },
      responseType: 'blob',
    })
    return response.data
  },

  async validateBooks(file: File): Promise<ImportValidationResult> {
    const result = await upload(file, true)
    if (result.dryRun !== true) throw new Error('The server returned an invalid import preview.')
    return result
  },

  async importBooks(file: File): Promise<ImportBooksResult> {
    const result = await upload(file, false)
    if (result.dryRun !== false) throw new Error('The server returned an invalid import result.')
    return result
  },
}