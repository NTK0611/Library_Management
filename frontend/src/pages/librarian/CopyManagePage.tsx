import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import BarcodeInput from '../../components/BarcodeInput'
import BarcodeScanner from '../../components/BarcodeScanner'
import Navbar from '../../components/Navbar'
import Pagination from '../../components/Pagination'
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

  const load = async (targetPage = page) => {
    try {
      setError('')
      const [copies, booksResult] = await Promise.all([copyApi.list({ page: targetPage, limit: PAGE_SIZE }), bookApi.list({ limit: 100 })])
      setRows(copies.items)
      setTotal(copies.total)
      setBooks(booksResult.items)
    } catch {
      setError('Unable to load copies. Verify the copy management API is available.')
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
      .catch(() => { if (active) setError('Unable to load copies. Verify the copy management API is available.') })
    return () => { active = false }
  }, [page])

  const addCopy = async (event: FormEvent) => {
    event.preventDefault()
    try {
      await copyApi.create({ bookId, barcode: barcode.trim(), shelfLocation: location.trim() || undefined })
      setBarcode('')
      setLocation('')
      setNotice('Copy added successfully.')
      setPage(1)
      await load(1)
    } catch {
      setError('Unable to add copy. Check that the barcode is unique.')
    }
  }

  const scan = async (value: string) => {
    setScanValue(value)
    try {
      const copy = await copyApi.getByBarcode(value)
      setNotice(`${copy.book?.title || 'Copy'} (${copy.barcode}) — ${copy.availabilityStatus}`)
    } catch {
      setNotice(`Barcode ${value} was not found.`)
    }
  }

  const updateStatus = async (copy: BookCopy, availabilityStatus: BookCopy['availabilityStatus']) => {
    try {
      await copyApi.update(copy.id, { availabilityStatus })
      await load()
    } catch {
      setError('Unable to update copy status.')
    }
  }

  const remove = async (id: string) => {
    if (!window.confirm('Remove this copy from the catalog?')) return
    try { await copyApi.remove(id); await load() }
    catch { setError('Unable to remove this copy. It may have an active loan.') }
  }

  return (
    <Navbar><div className="page">
      <div className="page-head"><div><h1>Physical Copy Management</h1><p>Add, scan and update individual book copies.</p></div></div>
      {error && <p className="error">{error}</p>}{notice && <p className="notice">{notice}</p>}
      <section className="card card-pad manager-book-form">
        <h2>Add a physical copy</h2>
        <form className="toolbar" onSubmit={addCopy}>
          <select required value={bookId} onChange={(event) => setBookId(event.target.value)}><option value="">Select a book</option>{books.map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}</select>
          <input required value={barcode} onChange={(event) => setBarcode(event.target.value)} placeholder="Barcode" />
          <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Shelf location" />
          <button className="btn" type="submit">Add copy</button>
        </form>
      </section>
      <section className="card card-pad scanner-panel">
        <BarcodeInput value={scanValue} onChange={setScanValue} onScan={(value) => void scan(value)} />
        <BarcodeScanner onScan={(value) => void scan(value)} />
      </section>
      <section className="card table-wrap"><table><thead><tr><th>Book</th><th>Barcode</th><th>Location</th><th>Availability</th><th>Condition</th><th>Actions</th></tr></thead><tbody>
        {rows.map((copy) => <tr key={copy.id}><td>{copy.book?.title || books.find((book) => book.id === copy.bookId)?.title || '-'}</td><td>{copy.barcode}</td><td>{copy.shelfLocation || '-'}</td><td><select value={copy.availabilityStatus} onChange={(event) => void updateStatus(copy, event.target.value as BookCopy['availabilityStatus'])}><option value="AVAILABLE">Available</option><option value="BORROWED">Borrowed</option><option value="RESERVED">Reserved</option><option value="LOST">Lost</option><option value="MAINTENANCE">Maintenance</option></select></td><td>{copy.conditionStatus}</td><td><button className="btn danger small" type="button" onClick={() => void remove(copy.id)}>Delete</button></td></tr>)}
      </tbody></table>{rows.length === 0 && <div className="empty">No physical copies found.</div>}</section>
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={setPage} itemLabel="copies" />
    </div></Navbar>
  )
}
