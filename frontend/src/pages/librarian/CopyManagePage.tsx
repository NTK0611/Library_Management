import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import BarcodeInput from '../../components/BarcodeInput'
import BarcodeScanner from '../../components/BarcodeScanner'
import ConfirmDialog from '../../components/ConfirmDialog'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import Pagination from '../../components/Pagination'
import { getErrorMessage } from '../../api/apiError'
import { bookApi } from '../../api/bookApi'
import { copyApi } from '../../api/copyApi'
import type { Book, BookCopy } from '../../types'

const PAGE_SIZE = 20

export default function CopyManagePage() {
  const [rows, setRows] = useState<BookCopy[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [books, setBooks] = useState<Book[]>([])
  const [bookId, setBookId] = useState('')
  const [barcode, setBarcode] = useState('')
  const [location, setLocation] = useState('')
  const [scanValue, setScanValue] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingStatusId, setSavingStatusId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BookCopy | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = async (targetPage = page) => {
    setLoading(true)
    try {
      setError('')
      const [copies, booksResult] = await Promise.all([copyApi.list({ page: targetPage, limit: PAGE_SIZE }), bookApi.list({ limit: 100 })])
      setRows(copies.items)
      setTotal(copies.total)
      setBooks(booksResult.items)
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    let active = true
    Promise.all([copyApi.list({ page, limit: PAGE_SIZE }), bookApi.list({ limit: 100 })])
      .then(([copies, booksResult]) => {
        if (!active) return
        setRows(copies.items)
        setTotal(copies.total)
        setBooks(booksResult.items)
      })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page])

  const addCopy = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await copyApi.create({ bookId, barcode: barcode.trim(), shelfLocation: location.trim() || undefined })
      setBarcode('')
      setLocation('')
      setNotice('Copy added successfully.')
      setPage(1)
      await load(1)
    } catch (addError) {
      setError(getErrorMessage(addError))
    } finally {
      setSaving(false)
    }
  }

  const scan = async (value: string) => {
    setScanValue(value)
    try {
      const copy = await copyApi.getByBarcode(value)
      setNotice(`${copy.book?.title || 'Copy'} (${copy.barcode}) — ${copy.availabilityStatus}`)
    } catch (scanError) {
      setError(getErrorMessage(scanError))
    }
  }

  const updateStatus = async (copy: BookCopy, availabilityStatus: BookCopy['availabilityStatus']) => {
    setSavingStatusId(copy.id)
    setError('')
    try {
      await copyApi.update(copy.id, { availabilityStatus })
      await load()
    } catch (statusError) {
      setError(getErrorMessage(statusError))
    } finally {
      setSavingStatusId(null)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try { await copyApi.remove(deleteTarget.id); setDeleteTarget(null); await load() }
    catch (deleteError) { setError(getErrorMessage(deleteError)) }
    finally { setDeleting(false) }
  }

  return (
    <Navbar><div className="page">
      <div className="page-head"><div><h1>Physical Copy Management</h1><p>Add, scan and update individual book copies.</p></div></div>
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}{notice && <p className="notice" role="status">{notice}</p>}
      <section className="card card-pad manager-book-form">
        <h2>Add a physical copy</h2>
        <form className="toolbar" onSubmit={addCopy}>
          <select required disabled={saving} value={bookId} onChange={(event) => setBookId(event.target.value)}><option value="">Select a book</option>{books.map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}</select>
          <input required disabled={saving} value={barcode} onChange={(event) => setBarcode(event.target.value)} placeholder="Barcode" />
          <input disabled={saving} value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Shelf location" />
          <button className="btn" type="submit" disabled={saving}>{saving ? 'Adding...' : 'Add copy'}</button>
        </form>
      </section>
      <section className="card card-pad scanner-panel">
        <BarcodeInput value={scanValue} onChange={setScanValue} onScan={(value) => void scan(value)} />
        <BarcodeScanner onScan={(value) => void scan(value)} />
      </section>
      <section className="card table-wrap">{loading ? <Loading label="Loading copies..." /> : <table><thead><tr><th>Book</th><th>Barcode</th><th>Location</th><th>Availability</th><th>Condition</th><th>Actions</th></tr></thead><tbody>
        {rows.map((copy) => <tr key={copy.id}><td>{copy.book?.title || books.find((book) => book.id === copy.bookId)?.title || '-'}</td><td>{copy.barcode}</td><td>{copy.shelfLocation || '-'}</td><td><select value={copy.availabilityStatus} disabled={savingStatusId === copy.id} onChange={(event) => void updateStatus(copy, event.target.value as BookCopy['availabilityStatus'])}><option value="AVAILABLE">Available</option><option value="BORROWED">Borrowed</option><option value="RESERVED">Reserved</option><option value="LOST">Lost</option><option value="MAINTENANCE">Maintenance</option></select></td><td>{copy.conditionStatus}</td><td><button className="btn danger small" type="button" disabled={deleting} onClick={() => setDeleteTarget(copy)}>Delete</button></td></tr>)}
      </tbody></table>}{!loading && rows.length === 0 && <div className="empty">No physical copies found.</div>}</section>
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={setPage} itemLabel="copies" />
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Remove physical copy?"
        message={deleteTarget ? `Remove copy ${deleteTarget.barcode}? Copies with active loans cannot be removed.` : ''}
        confirmText={deleting ? 'Removing...' : 'Remove'}
        danger
        confirmDisabled={deleting}
        onConfirm={() => void remove()}
        onCancel={() => { if (!deleting) setDeleteTarget(null) }}
      />
    </div></Navbar>
  )
}
