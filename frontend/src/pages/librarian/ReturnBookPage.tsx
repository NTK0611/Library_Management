import { useEffect, useMemo, useState } from 'react'
import BarcodeInput from '../../components/BarcodeInput'
import BarcodeScanner from '../../components/BarcodeScanner'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import Pagination from '../../components/Pagination'
import { borrowApi } from '../../api/borrowApi'
import { getErrorMessage } from '../../api/apiError'
import type { BorrowRecord } from '../../types'

const PAGE_SIZE = 20

export default function ReturnBookPage() {
  const [records, setRecords] = useState<BorrowRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [selectedRecord, setSelectedRecord] = useState('')
  const [barcode, setBarcode] = useState('')
  const [conditions, setConditions] = useState<Record<string, 'GOOD' | 'DAMAGED' | 'LOST'>>({})
  const [fineAmounts, setFineAmounts] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = async (targetPage = page) => {
    setLoading(true)
    try {
      const result = await borrowApi.list({ page: targetPage, limit: PAGE_SIZE })
      setRecords(result.items)
      setTotal(result.total)
      setError('')
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    let active = true
    borrowApi.list({ page, limit: PAGE_SIZE })
      .then((result) => { if (active) { setRecords(result.items); setTotal(result.total) } })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page])

  const record = records.find((item) => item.id === selectedRecord)
  const activeDetails = useMemo(
    () => record?.details.filter((detail) => !detail.returnDate && ['BORROWED', 'OVERDUE'].includes(detail.status)) || [],
    [record],
  )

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
    const selectedDetails = activeDetails.filter((detail) => conditions[detail.id])
    const invalidFineDetail = selectedDetails.find((detail) => {
      const condition = conditions[detail.id]
      if (condition !== 'DAMAGED' && condition !== 'LOST') return false
      const amount = fineAmounts[detail.id]
      return !amount?.trim() || !Number.isFinite(Number(amount)) || Number(amount) < 0
    })
    if (selectedDetails.length === 0) {
      setError('Scan or select at least one copy to return.')
      return
    }
    if (invalidFineDetail) {
      setError(`Enter a valid non-negative fine amount for ${invalidFineDetail.copy.barcode}.`)
      return
    }
    const details = selectedDetails.map((detail) => {
      const conditionStatus = conditions[detail.id]!
      const amount = Number(fineAmounts[detail.id])
      return {
        copyId: detail.copyId,
        conditionStatus,
        ...(conditionStatus === 'DAMAGED' ? { damageFineAmount: amount } : {}),
        ...(conditionStatus === 'LOST' ? { lostFineAmount: amount } : {}),
      }
    })
    setSaving(true)
    setError('')
    try {
      await borrowApi.returnRecord(record.id, details)
      setMessage(`${details.length} copy/copies returned successfully.`)
      setConditions({})
      setFineAmounts({})
      await load()
    } catch (error) {
      setError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Navbar><div className="page">
      <div className="page-head"><div><h1>Book Returns</h1><p>Scan barcodes, record copy condition and complete returns.</p></div></div>
      {message && <p className="notice" role="status">{message}</p>}{error && <ErrorMessage message={error} onRetry={() => void load()} />}
      <section className="card card-pad manager-book-form">
        <label className="stacked-field">Borrow record
          <select value={selectedRecord} disabled={loading || saving} onChange={(event) => { setSelectedRecord(event.target.value); setConditions({}); setFineAmounts({}) }}>
            <option value="">Select a borrower and record</option>
            {records.filter((item) => item.details.some((detail) => !detail.returnDate && ['BORROWED', 'OVERDUE'].includes(detail.status))).map((item) => <option key={item.id} value={item.id}>{item.borrower.fullName} — {item.borrower.email} — {item.id.slice(0, 8)}</option>)}
          </select>
        </label>
        {loading ? <Loading label="Loading borrow records..." /> : <Pagination page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={(nextPage) => { setPage(nextPage); setSelectedRecord(''); setConditions({}); setFineAmounts({}) }} itemLabel="borrow records" />}
        {record && <div className="scanner-panel"><BarcodeInput value={barcode} onChange={setBarcode} onScan={scan} /><BarcodeScanner onScan={scan} /></div>}
        {record && <div className="table-wrap"><table><thead><tr><th>Title</th><th>Barcode</th><th>Due date</th><th>Return condition</th><th>Include</th></tr></thead><tbody>
          {activeDetails.map((detail) => <tr key={detail.id}><td>{detail.copy.book?.title || '-'}</td><td>{detail.copy.barcode}</td><td>{new Date(detail.dueDate).toLocaleDateString()}</td><td><select disabled={saving} value={conditions[detail.id] || ''} onChange={(event) => setConditions((current) => ({ ...current, [detail.id]: event.target.value as 'GOOD' | 'DAMAGED' | 'LOST' }))}><option value="">Select condition</option><option value="GOOD">Good</option><option value="DAMAGED">Damaged</option><option value="LOST">Lost</option></select>{(conditions[detail.id] === 'DAMAGED' || conditions[detail.id] === 'LOST') && <input aria-label={`Fine amount for ${detail.copy.barcode}`} type="number" min="0" step="1" required disabled={saving} value={fineAmounts[detail.id] ?? ''} onChange={(event) => setFineAmounts((current) => ({ ...current, [detail.id]: event.target.value }))} placeholder="Fine amount" />}</td><td><input aria-label={`Include ${detail.copy.barcode}`} type="checkbox" disabled={saving} checked={Boolean(conditions[detail.id])} onChange={(event) => setConditions((current) => event.target.checked ? { ...current, [detail.id]: 'GOOD' } : Object.fromEntries(Object.entries(current).filter(([id]) => id !== detail.id)))} /></td></tr>)}
        </tbody></table>{activeDetails.length === 0 && <div className="empty">No active copies on this record.</div>}</div>}
        <button className="btn" type="button" disabled={!record || saving} onClick={() => void submitReturn()}>{saving ? 'Completing returns...' : 'Complete selected returns'}</button>
      </section>
    </div></Navbar>
  )
}
