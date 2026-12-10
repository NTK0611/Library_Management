import { useEffect, useState } from 'react'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import Pagination from '../../components/Pagination'
import { getErrorMessage } from '../../api/apiError'
import { auditApi, type AuditLog } from '../../api/auditApi'

const PAGE_SIZE = 20

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('')
  const [entityType, setEntityType] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const load = async (targetPage = page) => {
    setLoading(true)
    try {
      setError('')
      const result = await auditApi.list({ action: action || undefined, entityType: entityType || undefined, page: targetPage, limit: PAGE_SIZE })
      setLogs(result.items)
      setTotal(result.total)
      setPage(targetPage)
    }
    catch (loadError) { setError(getErrorMessage(loadError)) }
    finally { setLoading(false) }
  }
  useEffect(() => {
    let active = true
    auditApi.list({ page: 1, limit: PAGE_SIZE })
      .then((result) => { if (active) { setLogs(result.items); setTotal(result.total) } })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const applyFilters = () => { void load(1) }
  return <Navbar><div className="page"><div className="page-head"><div><h1>Audit Log</h1><p>Review administrative and circulation actions.</p></div></div>
    {error && <ErrorMessage message={error} onRetry={() => void load()} />}
    <div className="toolbar card card-pad"><input value={action} onChange={(event) => setAction(event.target.value)} placeholder="Filter by action" /><input value={entityType} onChange={(event) => setEntityType(event.target.value)} placeholder="Filter by entity type" /><button className="btn" type="button" onClick={applyFilters}>Apply filters</button></div>
    <section className="card table-wrap">{loading ? <Loading label="Loading audit history..." /> : <table><thead><tr><th>Date</th><th>User</th><th>Action</th><th>Entity</th><th>Entity ID</th><th>Details</th></tr></thead><tbody>
      {logs.map((log) => <tr key={log.id}><td>{new Date(log.createdAt).toLocaleString()}</td><td>{log.user?.fullName || '-'}</td><td>{log.action}</td><td>{log.entityType}</td><td>{log.entityId || '-'}</td><td><code>{log.details ? JSON.stringify(log.details) : '-'}</code></td></tr>)}
    </tbody></table>}{!loading && logs.length === 0 && !error && <div className="empty">No audit records found.</div>}</section>
    <Pagination page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={(nextPage) => void load(nextPage)} itemLabel="audit records" />
  </div></Navbar>
}
