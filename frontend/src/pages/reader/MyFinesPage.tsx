import { useEffect, useState } from 'react'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import StatusBadge from '../../components/StatusBadge'
import { getErrorMessage } from '../../api/apiError'
import { fineApi } from '../../api/fineApi'
import type { Fine } from '../../types'

export default function MyFinesPage() {
  const [fines, setFines] = useState<Fine[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fineApi.listMine({ limit: 100 })
      .then((result) => { if (active) setFines(result.items) })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return <Navbar><div className="page">
    <div className="page-head"><div><h1>My Fines</h1><p>Review fines assigned to your account.</p></div></div>
    {error && <ErrorMessage message={error} />}
    <section className="card table-wrap">{loading ? <Loading label="Loading fines..." /> : <table><thead><tr><th>Reason</th><th>Amount</th><th>Description</th><th>Created</th><th>Status</th></tr></thead><tbody>
      {fines.map((fine) => <tr key={fine.id}><td>{fine.reason}</td><td>{Number(fine.amount).toLocaleString()} VND</td><td>{fine.description || '-'}</td><td>{new Date(fine.createdAt).toLocaleDateString()}</td><td><StatusBadge status={fine.isPaid ? 'PAID' : 'UNPAID'} /></td></tr>)}
    </tbody></table>}{!loading && fines.length === 0 && !error && <div className="empty">No fines found.</div>}</section>
  </div></Navbar>
}
