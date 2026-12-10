import { useState } from 'react'
import type { FormEvent } from 'react'
import BarcodeInput from '../../components/BarcodeInput'
import BarcodeScanner from '../../components/BarcodeScanner'
import Navbar from '../../components/Navbar'
import { borrowApi } from '../../api/borrowApi'
import { copyApi } from '../../api/copyApi'
import { getErrorMessage } from '../../api/apiError'
import type { BookCopy } from '../../types'

export default function CreateBorrowsPage() {
  const [borrowerId, setBorrowerId] = useState('')
  const [copies, setCopies] = useState<BookCopy[]>([])
  const [barcode, setBarcode] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const scan = async (value: string) => {
    setError('')
    if (!borrowerId.trim()) {
      setError('Enter the borrower ID before scanning copies.')
      return
    }
    try {
      const copy = await copyApi.getByBarcode(value)
      const reservedForBorrower = copy.availabilityStatus === 'RESERVED'
        && copy.readyReservation?.user.id === borrowerId.trim()
      if (copy.availabilityStatus !== 'AVAILABLE' && !reservedForBorrower) {
        if (copy.availabilityStatus === 'RESERVED' && !borrowerId.trim()) {
          setError('Enter the borrower ID first to verify the READY reservation.')
          return
        }
        const reservationOwner = copy.readyReservation?.user.fullName
        setError(reservationOwner
          ? `This copy is reserved for ${reservationOwner}.`
          : `Copy ${copy.barcode} is ${copy.availabilityStatus.toLowerCase()} and cannot be borrowed.`)
        return
      }
      if (copy.conditionStatus !== 'GOOD') {
        setError(`Copy ${copy.barcode} is not in good condition and cannot be borrowed.`)
        return
      }
      if (copies.some((item) => item.id === copy.id)) {
        setError('This copy is already in the current borrow list.')
        return
      }
      setCopies((current) => [...current, copy])
    } catch (error) {
      setError(getErrorMessage(error))
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await borrowApi.create({ borrowerId: borrowerId.trim(), copyIds: copies.map((copy) => copy.id) })
      setMessage('Borrow record created successfully.')
      setBorrowerId('')
      setCopies([])
    } catch (error) {
      setError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Navbar><div className="page">
      <div className="page-head"><div><h1>Create Borrow Record</h1><p>Scan copy barcodes and assign them to a library member.</p></div></div>
      {message && <p className="notice">{message}</p>}{error && <p className="error">{error}</p>}
      <section className="card card-pad manager-book-form">
        <label className="stacked-field">Borrower ID<input required value={borrowerId} onChange={(event) => setBorrowerId(event.target.value)} placeholder="Enter the member UUID" /></label>
        <div className="scanner-panel"><BarcodeInput value={barcode} onChange={setBarcode} onScan={(value) => void scan(value)} /><BarcodeScanner onScan={(value) => void scan(value)} /><p className="muted">Copies on hold can only be borrowed by the member whose READY reservation is active.</p></div>
        <div className="table-wrap"><table><thead><tr><th>Title</th><th>Barcode</th><th>Location</th><th></th></tr></thead><tbody>
          {copies.map((copy) => <tr key={copy.id}><td>{copy.book?.title || copy.bookId}</td><td>{copy.barcode}</td><td>{copy.shelfLocation || '-'}</td><td><button className="btn danger small" type="button" onClick={() => setCopies((current) => current.filter((item) => item.id !== copy.id))}>Remove</button></td></tr>)}
        </tbody></table>{copies.length === 0 && <div className="empty">Scan available copies to add them to this loan.</div>}</div>
        <form onSubmit={submit}><button className="btn" type="submit" disabled={saving || !borrowerId.trim() || copies.length === 0}>{saving ? 'Creating...' : `Create borrow (${copies.length} copies)`}</button></form>
      </section>
    </div></Navbar>
  )
}
