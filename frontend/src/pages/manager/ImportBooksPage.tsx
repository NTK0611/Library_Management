import { useState } from 'react'
import Navbar from '../../components/Navbar'
import { bookApi } from '../../api/bookApi'

interface ImportRow {
  isbn: string
  title: string
  publisher?: string
  publishYear?: number
  language?: string
  description?: string
  categoryIds: string[]
  authorIds: string[]
  line: number
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = []
  let value = ''
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index]
    if (character === '"' && line[index + 1] === '"' && quoted) {
      value += '"'
      index += 1
    } else if (character === '"') quoted = !quoted
    else if (character === ',' && !quoted) {
      cells.push(value.trim())
      value = ''
    } else value += character
  }
  cells.push(value.trim())
  return cells
}

export default function ImportBooksPage() {
  const [rows, setRows] = useState<ImportRow[]>([])
  const [error, setError] = useState('')
  const [result, setResult] = useState('')
  const [importing, setImporting] = useState(false)

  const selectFile = async (file?: File) => {
    if (!file) return
    setError('')
    setResult('')
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Choose a CSV file.')
      return
    }
    const lines = (await file.text()).split(/\r?\n/).filter((line) => line.trim())
    if (lines.length < 2) {
      setError('The CSV file must include a header and at least one book row.')
      return
    }
    const headers = parseCsvLine(lines[0]).map((header) => header.trim().toLowerCase())
    const required = ['isbn', 'title', 'categoryids', 'authorids']
    const missing = required.filter((header) => !headers.includes(header))
    if (missing.length) {
      setError(`Missing required CSV columns: ${missing.join(', ')}`)
      return
    }
    const parseField = (cells: string[], key: string) => cells[headers.indexOf(key)] || ''
    const parsed: ImportRow[] = lines.slice(1).map((line, index) => {
      const cells = parseCsvLine(line)
      const year = Number(parseField(cells, 'publishyear'))
      return {
        isbn: parseField(cells, 'isbn'),
        title: parseField(cells, 'title'),
        publisher: parseField(cells, 'publisher') || undefined,
        publishYear: Number.isInteger(year) && year > 0 ? year : undefined,
        language: parseField(cells, 'language') || 'Vietnamese',
        description: parseField(cells, 'description') || undefined,
        categoryIds: parseField(cells, 'categoryids').split(';').map((item) => item.trim()).filter(Boolean),
        authorIds: parseField(cells, 'authorids').split(';').map((item) => item.trim()).filter(Boolean),
        line: index + 2,
      }
    })
    const invalid = parsed.find((row) => !row.isbn || !row.title || row.categoryIds.length === 0 || row.authorIds.length === 0)
    if (invalid) {
      setError(`Row ${invalid.line} is missing ISBN, title, categoryIds or authorIds.`)
      return
    }
    setRows(parsed)
  }

  const importRows = async () => {
    setImporting(true)
    setError('')
    let imported = 0
    const failures: string[] = []
    for (const row of rows) {
      try {
        await bookApi.create({
          isbn: row.isbn,
          title: row.title,
          publisher: row.publisher,
          publishYear: row.publishYear,
          language: row.language,
          description: row.description,
          categoryIds: row.categoryIds,
          authorIds: row.authorIds,
        })
        imported += 1
      } catch {
        failures.push(`Line ${row.line} (${row.isbn})`)
      }
    }
    setResult(`${imported} of ${rows.length} books imported.`)
    if (failures.length) setError(`Import failed for: ${failures.join(', ')}. Successful rows were saved.`)
    if (!failures.length) setRows([])
    setImporting(false)
  }

  return <Navbar><div className="page">
    <div className="page-head"><div><h1>Import Books</h1><p>Preview and import book records from CSV.</p></div></div>
    <section className="card card-pad manager-book-form">
      <p>Required columns: <code>isbn,title,categoryIds,authorIds</code>. Use semicolons to separate multiple category or author IDs.</p>
      <label className="stacked-field">CSV file<input type="file" accept=".csv,text/csv" onChange={(event) => void selectFile(event.target.files?.[0])} /></label>
      {error && <p className="error">{error}</p>}{result && <p className="notice">{result}</p>}
      <div className="table-wrap"><table><thead><tr><th>Line</th><th>ISBN</th><th>Title</th><th>Category IDs</th><th>Author IDs</th></tr></thead><tbody>{rows.map((row) => <tr key={row.line}><td>{row.line}</td><td>{row.isbn}</td><td>{row.title}</td><td>{row.categoryIds.length}</td><td>{row.authorIds.length}</td></tr>)}</tbody></table></div>
      <button className="btn" type="button" disabled={!rows.length || importing} onClick={() => void importRows()}>{importing ? 'Importing...' : `Import ${rows.length} books`}</button>
    </section>
  </div></Navbar>
}
