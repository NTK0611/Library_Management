import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import StatusBadge from '../../components/StatusBadge'
import { fineApi } from '../../api/fineApi'
import type { Fine } from '../../types'

export default function MyFinesPage() {
  const [fines, setFines] = useState<Fine[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    void fineApi.listMine({ limit: 100 }).then((result) => setFines(result.items)).catch(() => setError('Unable to load your fines.'))
  }, [])
  return <Navbar><div className="page">
    <div className="page-head"><div><h1>My Fines</h1><p>Review fines assigned to your account.</p></div></div>
    {error && <p className="error">{error}</p>}
    <section className="card table-wrap"><table><thead><tr><th>Reason</th><th>Amount</th><th>Description</th><th>Created</th><th>Status</th></tr></thead><tbody>
      {fines.map((fine) => <tr key={fine.id}><td>{fine.reason}</td><td>{Number(fine.amount).toLocaleString()} VND</td><td>{fine.description || '-'}</td><td>{new Date(fine.createdAt).toLocaleDateString()}</td><td><StatusBadge status={fine.isPaid ? 'PAID' : 'UNPAID'} /></td></tr>)}
    </tbody></table>{fines.length === 0 && <div className="empty">No fines found.</div>}</section>
  </div></Navbar>
}
