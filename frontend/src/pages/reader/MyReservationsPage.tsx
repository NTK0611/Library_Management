import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import StatusBadge from '../../components/StatusBadge'
import { reservationApi } from '../../api/reservationApi'
import type { Reservation } from '../../types'

export default function MyReservationsPage() {
  const [rows, setRows] = useState<Reservation[]>([])
  const [error, setError] = useState('')
  const load = async () => {
    try { setError(''); setRows((await reservationApi.listMine({ limit: 100 })).items) }
    catch { setError('Unable to load your reservations.') }
  }
  useEffect(() => {
    let active = true
    reservationApi.listMine({ limit: 100 })
      .then((result) => { if (active) setRows(result.items) })
      .catch(() => { if (active) setError('Unable to load your reservations.') })
    return () => { active = false }
  }, [])
  const cancel = async (id: string) => {
    try { await reservationApi.cancel(id); await load() }
    catch { setError('Unable to cancel this reservation. It may no longer be cancellable.') }
  }
  return <Navbar><div className="page">
    <div className="page-head"><div><h1>My Reservations</h1><p>Track your position and reservation status.</p></div></div>
    {error && <p className="error">{error}</p>}
    <section className="card table-wrap"><table><thead><tr><th>Book</th><th>Reserved date</th><th>Queue position</th><th>Status</th><th></th></tr></thead><tbody>
      {rows.map((reservation) => <tr key={reservation.id}><td>{reservation.book.title}</td><td>{new Date(reservation.reservedAt).toLocaleDateString()}</td><td>{reservation.queuePosition ?? '-'}</td><td><StatusBadge status={reservation.status} /></td><td>{['PENDING', 'READY'].includes(reservation.status) && <button className="btn danger small" type="button" onClick={() => void cancel(reservation.id)}>Cancel</button>}</td></tr>)}
    </tbody></table>{rows.length === 0 && <div className="empty">No reservations found.</div>}</section>
  </div></Navbar>
}
