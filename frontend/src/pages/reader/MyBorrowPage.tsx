import { useEffect, useState } from 'react'
import { useAuth } from '../../context/useAuth'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import StatusBadge from '../../components/StatusBadge'
import { getErrorMessage } from '../../api/apiError'
import { borrowApi } from '../../api/borrowApi'
import type { BorrowRecord } from '../../types'

export default function MyBorrowPage() {
  const { user } = useAuth()
  const [records, setRecords] = useState<BorrowRecord[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [renewingId, setRenewingId] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      setRecords((await borrowApi.listMine({ limit: 100 })).items)
      setError('')
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    borrowApi.listMine({ limit: 100 })
      .then((result) => { if (active) setRecords(result.items) })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const renew = async (recordId: string, detailId: string) => {
    setRenewingId(detailId)
    setError('')
    setNotice('')
    try {
      await borrowApi.renew(recordId, detailId)
      setNotice('Renewal successful.')
      await load()
    } catch (renewError) {
      setError(getErrorMessage(renewError))
    } finally {
      setRenewingId(null)
    }
  }

  return <Navbar><div className="page">
    <div className="page-head"><div><h1>My Borrow Records</h1><p>Track due dates, returns and renewal availability.</p></div></div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {error && <ErrorMessage message={error} onRetry={() => void load()} />}
    <section className="card table-wrap">{loading ? <Loading label="Loading borrow records..." /> : <table><thead><tr><th>Book</th><th>Barcode</th><th>Borrowed</th><th>Due date</th><th>Status</th><th>Action</th></tr></thead><tbody>
      {records.flatMap((record) => record.details.map((detail) => <tr key={detail.id}><td>{detail.copy.book?.title || '-'}</td><td>{detail.copy.barcode}</td><td>{new Date(record.borrowDate).toLocaleDateString()}</td><td>{new Date(detail.dueDate).toLocaleDateString()}</td><td><StatusBadge status={detail.status} /></td><td>{detail.status === 'BORROWED' && !detail.returnDate && new Date(detail.dueDate).getTime() >= Date.now() && <button className="btn secondary small" type="button" disabled={renewingId === detail.id} onClick={() => void renew(record.id, detail.id)}>{renewingId === detail.id ? 'Renewing...' : 'Renew'}</button>}</td></tr>))}
    </tbody></table>}{!loading && records.length === 0 && !error && <div className="empty">No borrow records found for {user?.fullName || 'this account'}.</div>}</section>
  </div></Navbar>
}
