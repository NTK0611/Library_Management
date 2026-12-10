import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import { fineApi } from '../../api/fineApi'
import type { Fine } from '../../types'

const PAGE_SIZE = 20

export default function FinePaymentPage() {
  const [rows, setRows] = useState<Fine[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [isPaid, setIsPaid] = useState('false')
  const [error, setError] = useState('')
  const load = async (targetPage = page) => {
    try {
      setError('')
      const result = await fineApi.list({ isPaid, page: targetPage, limit: PAGE_SIZE })
      setRows(result.items)
      setTotal(result.total)
    }
    catch { setError('Unable to load fines.') }
  }
  useEffect(() => {
    let active = true
    fineApi.list({ isPaid, page, limit: PAGE_SIZE })
      .then((result) => { if (active) { setRows(result.items); setTotal(result.total) } })
      .catch(() => { if (active) setError('Unable to load fines.') })
    return () => { active = false }
  }, [isPaid, page])
  const pay = async (id: string) => {
    try { await fineApi.pay(id); await load() }
    catch { setError('Unable to record payment. The fine may already be paid.') }
  }
  return <Navbar><div className="page">
    <div className="page-head"><div><h1>Fine Payments</h1><p>Review and collect outstanding fines.</p></div></div>
    {error && <p className="error">{error}</p>}
    <div className="toolbar card card-pad"><label>Status <select value={isPaid} onChange={(event) => { setIsPaid(event.target.value); setPage(1) }}><option value="false">Unpaid</option><option value="true">Paid</option></select></label></div>
    <section className="card table-wrap"><table><thead><tr><th>Member</th><th>Reason</th><th>Amount</th><th>Created</th><th>Status</th><th></th></tr></thead><tbody>
      {rows.map((fine) => <tr key={fine.id}><td>{fine.user?.fullName || '-'}</td><td>{fine.reason}</td><td>{Number(fine.amount).toLocaleString()} VND</td><td>{new Date(fine.createdAt).toLocaleDateString()}</td><td><StatusBadge status={fine.isPaid ? 'PAID' : 'UNPAID'} /></td><td>{!fine.isPaid && <button className="btn small" type="button" onClick={() => void pay(fine.id)}>Record payment</button>}</td></tr>)}
    </tbody></table>{rows.length === 0 && <div className="empty">No fines found.</div>}</section>
    <Pagination page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={setPage} itemLabel="fines" />
  </div></Navbar>
}
