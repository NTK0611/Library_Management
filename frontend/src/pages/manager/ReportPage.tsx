import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import { bookApi } from '../../api/bookApi'
import { borrowApi } from '../../api/borrowApi'
import { fineApi } from '../../api/fineApi'
import type { Book, BorrowRecord, Fine } from '../../types'

export default function ReportPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [records, setRecords] = useState<BorrowRecord[]>([])
  const [fines, setFines] = useState<Fine[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    void Promise.all([bookApi.list({ limit: 100 }), borrowApi.list({ limit: 100 }), fineApi.list({ limit: 100 })])
      .then(([bookResult, borrowResult, fineResult]) => { setBooks(bookResult.items); setRecords(borrowResult.items); setFines(fineResult.items) })
      .catch(() => setError('Unable to load report data. Confirm your manager account has access to reports.'))
  }, [])
  const activeLoans = records.reduce((count, record) => count + record.details.filter((detail) => !detail.returnDate).length, 0)
  const overdueLoans = records.reduce((count, record) => count + record.details.filter((detail) => !detail.returnDate && new Date(detail.dueDate) < new Date()).length, 0)
  const outstanding = fines.filter((fine) => !fine.isPaid).reduce((sum, fine) => sum + Number(fine.amount), 0)
  return <Navbar><div className="page"><div className="page-head"><div><h1>Library Reports</h1><p>Current catalog, circulation and fine overview.</p></div><button className="btn secondary" type="button" onClick={() => window.print()}>Print report</button></div>
    {error && <p className="error">{error}</p>}
    <div className="report-grid">
      <article className="card report-card"><span>Catalog titles</span><strong>{books.length}</strong></article>
      <article className="card report-card"><span>Active loans</span><strong>{activeLoans}</strong></article>
      <article className="card report-card"><span>Overdue copies</span><strong>{overdueLoans}</strong></article>
      <article className="card report-card"><span>Outstanding fines</span><strong>{outstanding.toLocaleString()} VND</strong></article>
    </div>
    <section className="card table-wrap report-section"><h2>Borrowing activity</h2><table><thead><tr><th>Borrower</th><th>Borrowed on</th><th>Copies</th><th>Open</th><th>Overdue</th></tr></thead><tbody>
      {records.map((record) => <tr key={record.id}><td>{record.borrower.fullName}</td><td>{new Date(record.borrowDate).toLocaleDateString()}</td><td>{record.details.length}</td><td>{record.details.filter((detail) => !detail.returnDate).length}</td><td>{record.details.filter((detail) => !detail.returnDate && new Date(detail.dueDate) < new Date()).length}</td></tr>)}
    </tbody></table></section>
  </div></Navbar>
}
