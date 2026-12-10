import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import { fineApi } from '../../api/fineApi'
import type { Fine } from '../../types'

export default function FinePaymentPage() {
  const [rows, setRows] = useState<Fine[]>([])
  const [isPaid, setIsPaid] = useState('false')
  const [error, setError] = useState('')
  const load = async () => {
    try { setError(''); setRows((await fineApi.list({ isPaid, limit: 100 })).items) }
    catch { setError('Unable to load fines.') }
  }
  useEffect(() => {
    let active = true
    fineApi.list({ isPaid, limit: 100 })
      .then((result) => { if (active) setRows(result.items) })
      .catch(() => { if (active) setError('Unable to load fines.') })
    return () => { active = false }
  }, [isPaid])
  const pay = async (id: string) => {
    try { await fineApi.pay(id); await load() }
    catch { setError('Unable to record payment. The fine may already be paid.') }
  }
  return <Navbar><div className="page">
    <div className="page-head"><div><h1>Fine Payments</h1><p>Review and collect outstanding fines.</p></div></div>
    {error && <p className="error">{error}</p>}
    <div className="toolbar card card-pad"><label>Status <select value={isPaid} onChange={(event) => setIsPaid(event.target.value)}><option value="false">Unpaid</option><option value="true">Paid</option></select></label></div>
    <section className="card table-wrap"><table><thead><tr><th>Member</th><th>Reason</th><th>Amount</th><th>Created</th><th>Status</th><th></th></tr></thead><tbody>
      {rows.map((fine) => <tr key={fine.id}><td>{fine.user?.fullName || '-'}</td><td>{fine.reason}</td><td>{Number(fine.amount).toLocaleString()} VND</td><td>{new Date(fine.createdAt).toLocaleDateString()}</td><td><span className={`badge ${fine.isPaid ? 'paid' : 'unpaid'}`}>{fine.isPaid ? 'Paid' : 'Unpaid'}</span></td><td>{!fine.isPaid && <button className="btn small" type="button" onClick={() => void pay(fine.id)}>Record payment</button>}</td></tr>)}
    </tbody></table>{rows.length === 0 && <div className="empty">No fines found.</div>}</section>
  </div></Navbar>
}
