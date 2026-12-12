import { useEffect, useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import StatusBadge from '../../components/StatusBadge'
import { getErrorMessage } from '../../api/apiError'
import { reservationApi } from '../../api/reservationApi'
import type { Reservation } from '../../types'

export default function MyReservationsPage() {
  const [rows, setRows] = useState<Reservation[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [cancelTarget, setCancelTarget] = useState<Reservation | null>(null)
  const [canceling, setCanceling] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      setRows((await reservationApi.listMine({ limit: 100 })).items)
      setError('')
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    reservationApi.listMine({ limit: 100 })
      .then((result) => { if (active) setRows(result.items) })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const cancel = async () => {
    if (!cancelTarget) return
    setCanceling(true)
    setError('')
    try {
      await reservationApi.cancel(cancelTarget.id)
      setCancelTarget(null)
      await load()
    } catch (cancelError) {
      setError(getErrorMessage(cancelError))
    } finally {
      setCanceling(false)
    }
  }

  return <Navbar><div className="page">
    <div className="page-head"><div><h1>My Reservations</h1><p>Track your position and reservation status.</p></div></div>
    {error && <ErrorMessage message={error} onRetry={() => void load()} />}
    <section className="card table-wrap">{loading ? <Loading label="Loading reservations..." /> : <table><thead><tr><th>Book</th><th>Reserved date</th><th>Queue position</th><th>Status</th><th></th></tr></thead><tbody>
      {rows.map((reservation) => <tr key={reservation.id}><td>{reservation.book.title}</td><td>{new Date(reservation.reservedAt).toLocaleDateString()}</td><td>{reservation.queuePosition ?? '-'}</td><td><StatusBadge status={reservation.status} /></td><td>{['PENDING', 'READY'].includes(reservation.status) && <button className="btn danger small" type="button" disabled={canceling} onClick={() => setCancelTarget(reservation)}>Cancel</button>}</td></tr>)}
    </tbody></table>}{!loading && rows.length === 0 && !error && <div className="empty">No reservations found.</div>}</section>
    <ConfirmDialog
      open={cancelTarget !== null}
      title="Cancel reservation?"
      message={cancelTarget ? `Cancel the reservation for "${cancelTarget.book.title}"?` : ''}
      confirmText={canceling ? 'Cancelling...' : 'Cancel reservation'}
      danger
      confirmDisabled={canceling}
      onConfirm={() => void cancel()}
      onCancel={() => { if (!canceling) setCancelTarget(null) }}
    />
  </div></Navbar>
}
