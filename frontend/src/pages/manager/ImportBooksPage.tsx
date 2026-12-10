import { useState } from 'react'
import Navbar from '../../components/Navbar'
import { getErrorMessage } from '../../api/apiError'
import { importApi, type ImportTemplateFormat, type ImportValidationResult } from '../../api/importApi'

export default function ImportBooksPage() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<ImportValidationResult | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [validating, setValidating] = useState(false)
  const [importing, setImporting] = useState(false)

  const selectFile = async (selectedFile?: File) => {
    if (!selectedFile) return
    setError('')
    setNotice('')
    setFile(null)
    setPreview(null)
    const extension = selectedFile.name.toLowerCase().split('.').pop()
    if (extension !== 'csv' && extension !== 'xlsx') {
      setError('Choose a CSV or XLSX file.')
      return
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('The file must be 5 MB or smaller.')
      return
    }
    setFile(selectedFile)
    setValidating(true)
    try {
      const result = await importApi.validateBooks(selectedFile)
      setPreview(result)
      if (result.errorCount > 0) setError(`${result.errorCount} row(s) need correction before importing.`)
    } catch (validationError) {
      setFile(null)
      setError(getErrorMessage(validationError))
    } finally {
      setValidating(false)
    }
  }

  const downloadTemplate = async (format: ImportTemplateFormat) => {
    setError('')
    setDownloading(true)
    try {
      const blob = await importApi.getTemplate(format)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `library-books-import-template.${format}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 0)
    } catch (downloadError) {
      setError(getErrorMessage(downloadError))
    } finally {
      setDownloading(false)
    }
  }

  const importFile = async () => {
    if (!file || !preview || preview.errorCount > 0 || preview.validCount === 0) return
    setImporting(true)
    setError('')
    try {
      const result = await importApi.importBooks(file)
      if (!result.imported) {
        setError(result.message || 'The import was rejected. Review the row errors and try again.')
        return
      }
      setNotice(`Import complete: ${result.createdBooks ?? 0} new titles, ${result.existingBooksMatched ?? 0} existing titles matched, and ${result.createdCopies ?? 0} copies created.`)
      setFile(null)
      setPreview(null)
    } catch (importError) {
      setError(getErrorMessage(importError))
    } finally {
      setImporting(false)
    }
  }

  return <Navbar><div className="page">
    <div className="page-head"><div><h1>Import Books</h1><p>Validate a CSV or Excel file before importing it into the catalog.</p></div></div>
    <section className="card card-pad manager-book-form">
      <p>Use the import template. Separate multiple categories or authors with semicolons; each row also needs a unique barcode.</p>
      <div className="template-actions">
        <button className="btn secondary" type="button" disabled={downloading} onClick={() => void downloadTemplate('csv')}>Download CSV template</button>
        <button className="btn secondary" type="button" disabled={downloading} onClick={() => void downloadTemplate('xlsx')}>Download Excel template</button>
      </div>
      <label className="stacked-field">Import file<input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={validating || importing} onChange={(event) => { const selectedFile = event.target.files?.[0]; event.currentTarget.value = ''; void selectFile(selectedFile) }} /></label>
      {validating && <p role="status">Validating file...</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {preview && <>
        <p role="status">{preview.validCount} valid of {preview.totalRows} rows; {preview.errorCount} errors.</p>
        {preview.preview.length > 0 && <div className="table-wrap"><table><thead><tr><th>Row</th><th>ISBN</th><th>Title</th><th>Barcode</th><th>Categories</th><th>Authors</th></tr></thead><tbody>
          {preview.preview.map((row) => <tr key={row.rowNumber}><td>{row.rowNumber}</td><td>{row.isbn}</td><td>{row.title}</td><td>{row.barcode}</td><td>{row.categories.join(', ')}</td><td>{row.authors.join(', ')}</td></tr>)}
        </tbody></table></div>}
        {preview.errors.length > 0 && <div className="table-wrap import-errors"><table><thead><tr><th>Row</th><th>ISBN</th><th>Barcode</th><th>Problems</th></tr></thead><tbody>
          {preview.errors.map((rowError) => <tr key={`${rowError.rowNumber}-${rowError.barcode ?? rowError.isbn ?? 'row'}`}><td>{rowError.rowNumber}</td><td>{rowError.isbn || '—'}</td><td>{rowError.barcode || '—'}</td><td>{rowError.messages.join('; ')}</td></tr>)}
        </tbody></table></div>}
        <button className="btn" type="button" disabled={importing || validating || preview.errorCount > 0 || preview.validCount === 0} onClick={() => void importFile()}>
          {importing ? 'Importing...' : `Import ${preview.validCount} rows`}
        </button>
      </>}
    </section>
  </div></Navbar>
}
