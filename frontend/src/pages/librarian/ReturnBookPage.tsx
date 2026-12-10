import { useEffect, useMemo, useState } from 'react'
import BarcodeInput from '../../components/BarcodeInput'
import BarcodeScanner from '../../components/BarcodeScanner'
import Navbar from '../../components/Navbar'
import { borrowApi } from '../../api/borrowApi'
import type { BorrowRecord } from '../../types'

export default function ReturnBookPage() {
  const [records, setRecords] = useState<BorrowRecord[]>([])
  const [selectedRecord, setSelectedRecord] = useState('')
  const [barcode, setBarcode] = useState('')
  const [conditions, setConditions] = useState<Record<string, 'GOOD' | 'DAMAGED' | 'LOST'>>({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = async () => {
    try {
      const result = await borrowApi.list({ limit: 100 })
      setRecords(result.items)
    } catch {
      setError('Unable to load current borrow records.')
    }
  }
  useEffect(() => {
    let active = true
    borrowApi.list({ limit: 100 })
      .then((result) => { if (active) setRecords(result.items) })
      .catch(() => { if (active) setError('Unable to load current borrow records.') })
    return () => { active = false }
  }, [])

  const record = records.find((item) => item.id === selectedRecord)
  const activeDetails = useMemo(() => record?.details.filter((detail) => !detail.returnDate && detail.status === 'BORROWED') || [], [record])

  const scan = (value: string) => {
    const detail = activeDetails.find((item) => item.copy.barcode.toLowerCase() === value.toLowerCase())
    if (!detail) {
      setError('That barcode is not an active copy on the selected borrow record.')
      return
    }
    setConditions((current) => ({ ...current, [detail.id]: current[detail.id] || 'GOOD' }))
    setError('')
  }

  const submitReturn = async () => {
    if (!record) return
    const details = activeDetails
      .filter((detail) => conditions[detail.id])
      .map((detail) => ({ copyId: detail.copyId, conditionStatus: conditions[detail.id] }))
    if (details.length === 0) {
      setError('Scan or select at least one copy to return.')
      return
    }
    try {
      await borrowApi.returnRecord(record.id, details)
      setMessage(`${details.length} copy/copies returned successfully.`)
      setConditions({})
      await load()
    } catch {
      setError('Unable to process the return. The copy may already have been returned.')
    }
  }

  return (
    <Navbar><div className="page">
      <div className="page-head"><div><h1>Book Returns</h1><p>Scan barcodes, record copy condition and complete returns.</p></div></div>
      {message && <p className="notice">{message}</p>}{error && <p className="error">{error}</p>}
      <section className="card card-pad manager-book-form">
        <label className="stacked-field">Borrow record
          <select value={selectedRecord} onChange={(event) => { setSelectedRecord(event.target.value); setConditions({}) }}>
            <option value="">Select a borrower and record</option>
            {records.filter((item) => item.details.some((detail) => !detail.returnDate && detail.status === 'BORROWED')).map((item) => <option key={item.id} value={item.id}>{item.borrower.fullName} — {item.borrower.email} — {item.id.slice(0, 8)}</option>)}
          </select>
        </label>
        {record && <div className="scanner-panel"><BarcodeInput value={barcode} onChange={setBarcode} onScan={scan} /><BarcodeScanner onScan={scan} /></div>}
        {record && <div className="table-wrap"><table><thead><tr><th>Title</th><th>Barcode</th><th>Due date</th><th>Return condition</th><th>Include</th></tr></thead><tbody>
          {activeDetails.map((detail) => <tr key={detail.id}><td>{detail.copy.book?.title || '-'}</td><td>{detail.copy.barcode}</td><td>{new Date(detail.dueDate).toLocaleDateString()}</td><td><select value={conditions[detail.id] || ''} onChange={(event) => setConditions((current) => ({ ...current, [detail.id]: event.target.value as 'GOOD' | 'DAMAGED' | 'LOST' }))}><option value="">Select condition</option><option value="GOOD">Good</option><option value="DAMAGED">Damaged</option><option value="LOST">Lost</option></select></td><td><input aria-label={`Include ${detail.copy.barcode}`} type="checkbox" checked={Boolean(conditions[detail.id])} onChange={(event) => setConditions((current) => event.target.checked ? { ...current, [detail.id]: 'GOOD' } : Object.fromEntries(Object.entries(current).filter(([id]) => id !== detail.id)))} /></td></tr>)}
        </tbody></table>{activeDetails.length === 0 && <div className="empty">No active copies on this record.</div>}</div>}
        <button className="btn" type="button" disabled={!record} onClick={() => void submitReturn()}>Complete selected returns</button>
      </section>
    </div></Navbar>
  )
}
