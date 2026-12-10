import { useEffect, useState } from 'react'
import { useAuth } from '../../context/useAuth'
import Navbar from '../../components/Navbar'
import StatusBadge from '../../components/StatusBadge'
import { borrowApi } from '../../api/borrowApi'
import type { BorrowRecord } from '../../types'

export default function MyBorrowPage() {
  const { user } = useAuth()
  const [records, setRecords] = useState<BorrowRecord[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const load = async () => {
    try { setError(''); setRecords((await borrowApi.listMine({ limit: 100 })).items) }
    catch { setError('Unable to load your borrow records.') }
  }
  useEffect(() => {
    let active = true
    borrowApi.listMine({ limit: 100 })
      .then((result) => { if (active) setRecords(result.items) })
      .catch(() => { if (active) setError('Unable to load your borrow records.') })
    return () => { active = false }
  }, [])

  const renew = async (recordId: string, detailId: string) => {
    try { await borrowApi.renew(recordId, detailId); setNotice('Renewal successful.'); await load() }
    catch { setError('Unable to renew this copy. It may be overdue, reserved by another member or at its renewal limit.') }
  }

  return <Navbar><div className="page">
    <div className="page-head"><div><h1>My Borrow Records</h1><p>Track due dates, returns and renewal availability.</p></div></div>
    {notice && <p className="notice">{notice}</p>}{error && <p className="error">{error}</p>}
    <section className="card table-wrap"><table><thead><tr><th>Book</th><th>Barcode</th><th>Borrowed</th><th>Due date</th><th>Status</th><th>Action</th></tr></thead><tbody>
      {records.flatMap((record) => record.details.map((detail) => <tr key={detail.id}><td>{detail.copy.book?.title || '-'}</td><td>{detail.copy.barcode}</td><td>{new Date(record.borrowDate).toLocaleDateString()}</td><td>{new Date(detail.dueDate).toLocaleDateString()}</td><td><StatusBadge status={detail.status} /></td><td>{detail.status === 'BORROWED' && !detail.returnDate && new Date(detail.dueDate).getTime() >= Date.now() && <button className="btn secondary small" type="button" onClick={() => void renew(record.id, detail.id)}>Renew</button>}</td></tr>))}
    </tbody></table>{records.length === 0 && <div className="empty">No borrow records found for {user?.fullName || 'this account'}.</div>}</section>
  </div></Navbar>
}
