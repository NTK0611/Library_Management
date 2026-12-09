import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import { auditApi, type AuditLog } from '../../api/auditApi'

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [action, setAction] = useState('')
  const [entityType, setEntityType] = useState('')
  const [error, setError] = useState('')
  const load = async () => {
    try { setError(''); setLogs((await auditApi.list({ action: action || undefined, entityType: entityType || undefined, limit: 100 })).items) }
    catch { setError('Unable to load audit history. The audit API may not be enabled on this server.') }
  }
  useEffect(() => {
    let active = true
    auditApi.list({ limit: 100 })
      .then((result) => { if (active) setLogs(result.items) })
      .catch(() => { if (active) setError('Unable to load audit history. The audit API may not be enabled on this server.') })
    return () => { active = false }
  }, [])
  return <Navbar><div className="page"><div className="page-head"><div><h1>Audit Log</h1><p>Review administrative and circulation actions.</p></div></div>
    {error && <p className="error">{error}</p>}
    <div className="toolbar card card-pad"><input value={action} onChange={(event) => setAction(event.target.value)} placeholder="Filter by action" /><input value={entityType} onChange={(event) => setEntityType(event.target.value)} placeholder="Filter by entity type" /><button className="btn" type="button" onClick={() => void load()}>Apply filters</button></div>
    <section className="card table-wrap"><table><thead><tr><th>Date</th><th>User</th><th>Action</th><th>Entity</th><th>Entity ID</th><th>Details</th></tr></thead><tbody>
      {logs.map((log) => <tr key={log.id}><td>{new Date(log.createdAt).toLocaleString()}</td><td>{log.user?.fullName || '-'}</td><td>{log.action}</td><td>{log.entityType}</td><td>{log.entityId || '-'}</td><td><code>{log.details ? JSON.stringify(log.details) : '-'}</code></td></tr>)}
    </tbody></table>{logs.length === 0 && !error && <div className="empty">No audit records found.</div>}</section>
  </div></Navbar>
}
