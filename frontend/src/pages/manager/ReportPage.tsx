import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { reportApi } from '../../api/reportApi'
import type { ReportSummary, TopBookFilters, TopBookReport } from '../../api/reportApi'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import { getErrorMessage } from '../../api/apiError'

export default function ReportPage() {
  const [summary, setSummary] = useState<ReportSummary | null>(null)
  const [topBooks, setTopBooks] = useState<TopBookReport[]>([])
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [limit, setLimit] = useState('10')
  const [filters, setFilters] = useState<TopBookFilters>({ limit: 10 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const fetchReports = async () => {
      try {
        const [summaryResult, topBooksResult] = await Promise.all([
          reportApi.getSummary(),
          reportApi.getTopBooks(filters),
        ])
        if (active) {
          setSummary(summaryResult)
          setTopBooks(topBooksResult)
          setError('')
        }
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError))
          setSummary(null)
          setTopBooks([])
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void fetchReports()
    return () => { active = false }
  }, [filters])

  const submitFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (from && to && from > to) {
      setError('The start date must be on or before the end date.')
      return
    }
    setError('')
    setLoading(true)
    setFilters({
      limit: Number(limit),
      ...(from && { from }),
      ...(to && { to }),
    })
  }

  const retry = () => {
    setError('')
    setLoading(true)
    setFilters((currentFilters) => ({ ...currentFilters }))
  }

  return <Navbar><div className="page"><div className="page-head"><div><h1>Library Reports</h1><p>Current catalog, circulation and fine overview.</p></div><button className="btn secondary" type="button" onClick={() => window.print()}>Print report</button></div>
    <form className="toolbar card card-pad" onSubmit={submitFilters}>
      <label>From <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
      <label>To <input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
      <label>Top books <select value={limit} onChange={(event) => setLimit(event.target.value)}>
        <option value="5">5</option><option value="10">10</option><option value="20">20</option><option value="50">50</option>
      </select></label>
      <button className="btn" type="submit" disabled={loading}>Apply filters</button>
    </form>
    {error && <ErrorMessage message={error} onRetry={retry} />}
    {loading && <Loading label="Loading reports..." />}
    {!loading && summary && <>
      <div className="report-grid">
        <article className="card report-card"><span>Active titles</span><strong>{summary.books.totalActive.toLocaleString()}</strong></article>
        <article className="card report-card"><span>Active copies</span><strong>{summary.copies.totalActive.toLocaleString()}</strong></article>
        <article className="card report-card"><span>Borrowed copies</span><strong>{summary.borrows.currentlyBorrowedCopies.toLocaleString()}</strong></article>
        <article className="card report-card"><span>Overdue copies</span><strong>{summary.borrows.overdueCopies.toLocaleString()}</strong></article>
        <article className="card report-card"><span>Registered users</span><strong>{summary.users.total.toLocaleString()}</strong></article>
        <article className="card report-card"><span>Unpaid fines</span><strong>{summary.fines.unpaidAmount.toLocaleString()} VND</strong></article>
        <article className="card report-card"><span>Pending reservations</span><strong>{summary.reservations.pending.toLocaleString()}</strong></article>
        <article className="card report-card"><span>Ready reservations</span><strong>{summary.reservations.ready.toLocaleString()}</strong></article>
      </div>
      <section className="card table-wrap report-section">
        <h2>Copies by availability</h2>
        <table><thead><tr><th>Status</th><th>Copies</th></tr></thead><tbody>
          {Object.entries(summary.copies.byStatus).map(([status, count]) => <tr key={status}><td>{status}</td><td>{count.toLocaleString()}</td></tr>)}
        </tbody></table>
      </section>
      <section className="card table-wrap report-section">
        <h2>Most borrowed books</h2>
        <table><thead><tr><th>Title</th><th>ISBN</th><th>Authors</th><th>Borrow count</th></tr></thead><tbody>
          {topBooks.map((book) => <tr key={book.bookId}>
            <td>{book.title}</td><td>{book.isbn}</td><td>{book.authors.map((author) => author.name).join(', ') || '—'}</td><td>{book.borrowCount.toLocaleString()}</td>
          </tr>)}
          {topBooks.length === 0 && <tr><td colSpan={4}>No borrowing activity found for this period.</td></tr>}
        </tbody></table>
      </section>
      <p className="muted">Report generated {new Date(summary.generatedAt).toLocaleString()}</p>
    </>}
  </div></Navbar>
}
