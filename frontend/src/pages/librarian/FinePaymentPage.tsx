import { useEffect, useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import { getErrorMessage } from '../../api/apiError'
import { fineApi } from '../../api/fineApi'
import type { Fine } from '../../types'

const PAGE_SIZE = 20

export default function FinePaymentPage() {
  const [rows, setRows] = useState<Fine[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [isPaid, setIsPaid] = useState('false')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [payTarget, setPayTarget] = useState<Fine | null>(null)
  const [paying, setPaying] = useState(false)
  const load = async (targetPage = page) => {
    setLoading(true)
    try {
      setError('')
      const result = await fineApi.list({ isPaid, page: targetPage, limit: PAGE_SIZE })
      setRows(result.items)
      setTotal(result.total)
    }
    catch (loadError) { setError(getErrorMessage(loadError)) }
    finally { setLoading(false) }
  }
  useEffect(() => {
    let active = true
    fineApi.list({ isPaid, page, limit: PAGE_SIZE })
      .then((result) => { if (active) { setRows(result.items); setTotal(result.total) } })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [isPaid, page])
  const pay = async () => {
    if (!payTarget) return
    setPaying(true)
    setError('')
    try { await fineApi.pay(payTarget.id); setPayTarget(null); await load() }
    catch (payError) { setError(getErrorMessage(payError)) }
    finally { setPaying(false) }
  }
  return <Navbar><div className="page">
    <div className="page-head"><div><h1>Fine Payments</h1><p>Review and collect outstanding fines.</p></div></div>
    {error && <ErrorMessage message={error} onRetry={() => void load()} />}
    <div className="toolbar card card-pad"><label>Status <select value={isPaid} onChange={(event) => { setIsPaid(event.target.value); setPage(1) }}><option value="false">Unpaid</option><option value="true">Paid</option></select></label></div>
    <section className="card table-wrap">{loading ? <Loading label="Loading fines..." /> : <table><thead><tr><th>Member</th><th>Reason</th><th>Amount</th><th>Created</th><th>Status</th><th></th></tr></thead><tbody>
      {rows.map((fine) => <tr key={fine.id}><td>{fine.user?.fullName || '-'}</td><td>{fine.reason}</td><td>{Number(fine.amount).toLocaleString()} VND</td><td>{new Date(fine.createdAt).toLocaleDateString()}</td><td><StatusBadge status={fine.isPaid ? 'PAID' : 'UNPAID'} /></td><td>{!fine.isPaid && <button className="btn small" type="button" disabled={paying} onClick={() => setPayTarget(fine)}>Record payment</button>}</td></tr>)}
    </tbody></table>}{!loading && rows.length === 0 && <div className="empty">No fines found.</div>}</section>
    <Pagination page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={setPage} itemLabel="fines" />
    <ConfirmDialog
      open={payTarget !== null}
      title="Record fine payment?"
      message={payTarget ? `Mark ${Number(payTarget.amount).toLocaleString()} VND for ${payTarget.user?.fullName || 'this member'} as paid?` : ''}
      confirmText={paying ? 'Recording...' : 'Record payment'}
      confirmDisabled={paying}
      onConfirm={() => void pay()}
      onCancel={() => { if (!paying) setPayTarget(null) }}
    />
  </div></Navbar>
}
