import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import BarcodeInput from '../../components/BarcodeInput'
import BarcodeScanner from '../../components/BarcodeScanner'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import { getErrorMessage } from '../../api/apiError'
import { borrowApi } from '../../api/borrowApi'
import { copyApi } from '../../api/copyApi'
import { userApi } from '../../api/userApi'
import type { BookCopy, BorrowerOption } from '../../types'

export default function CreateBorrowsPage() {
  const [borrowerSearch, setBorrowerSearch] = useState('')
  const [selectedBorrower, setSelectedBorrower] = useState<BorrowerOption | null>(null)
  const [borrowerMatches, setBorrowerMatches] = useState<BorrowerOption[]>([])
  const [searchingBorrowers, setSearchingBorrowers] = useState(false)
  const [copies, setCopies] = useState<BookCopy[]>([])
  const [barcode, setBarcode] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const keyword = borrowerSearch.trim()
    if (selectedBorrower || keyword.length < 2) return

    let active = true
    const timeout = window.setTimeout(() => {
      setSearchingBorrowers(true)
      userApi.searchBorrowers(keyword)
        .then((matches) => { if (active) setBorrowerMatches(matches) })
        .catch((searchError: unknown) => { if (active) setError(getErrorMessage(searchError)) })
        .finally(() => { if (active) setSearchingBorrowers(false) })
    }, 250)

    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [borrowerSearch, selectedBorrower])

  const selectBorrower = (borrower: BorrowerOption) => {
    setSelectedBorrower(borrower)
    setBorrowerSearch(`${borrower.fullName} (${borrower.email})`)
    setBorrowerMatches([])
    setSearchingBorrowers(false)
    setCopies([])
    setError('')
    setMessage('')
  }

  const changeBorrowerSearch = (value: string) => {
    setBorrowerSearch(value)
    setBorrowerMatches([])
    setError('')
    if (value.trim().length < 2) setSearchingBorrowers(false)
    if (selectedBorrower) {
      setSelectedBorrower(null)
      setCopies([])
      setMessage('Borrower changed. Select a borrower again before scanning copies.')
    }
  }

  const scan = async (value: string) => {
    setError('')
    if (!selectedBorrower) {
      setError('Search for and select a borrower before scanning copies.')
      return
    }
    try {
      const copy = await copyApi.getByBarcode(value)
      const reservedForBorrower = copy.availabilityStatus === 'RESERVED'
        && copy.readyReservation?.user.id === selectedBorrower.id
      if (copy.availabilityStatus !== 'AVAILABLE' && !reservedForBorrower) {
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
    } catch (scanError) {
      setError(getErrorMessage(scanError))
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedBorrower) {
      setError('Select a borrower before creating the borrow record.')
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await borrowApi.create({ borrowerId: selectedBorrower.id, copyIds: copies.map((copy) => copy.id) })
      setMessage(`Borrow record created for ${selectedBorrower.fullName}.`)
      setBorrowerSearch('')
      setSelectedBorrower(null)
      setBorrowerMatches([])
      setCopies([])
      setBarcode('')
    } catch (submitError) {
      setError(getErrorMessage(submitError))
    } finally {
      setSaving(false)
    }
  }

  const canShowBorrowerList = !selectedBorrower && borrowerSearch.trim().length >= 2

  return (
    <Navbar><div className="page">
      <div className="page-head"><div><h1>Create Borrow Record</h1><p>Find a library member, then scan copies to assign them.</p></div></div>
      {message && <p className="notice" role="status">{message}</p>}
      {error && <ErrorMessage message={error} />}
      <section className="card card-pad manager-book-form">
        <label className="stacked-field" htmlFor="borrower-search">Borrower
          <input
            id="borrower-search"
            type="search"
            autoComplete="off"
            role="combobox"
            disabled={saving}
            aria-autocomplete="list"
            aria-expanded={canShowBorrowerList}
            aria-controls="borrower-search-results"
            value={borrowerSearch}
            onChange={(event) => changeBorrowerSearch(event.target.value)}
            placeholder="Search by name, email or member code"
          />
        </label>
        {searchingBorrowers && <Loading label="Searching borrowers..." />}
        {canShowBorrowerList && !searchingBorrowers && (
          <div className="borrower-results" id="borrower-search-results" role="listbox" aria-label="Borrower search results">
            {borrowerMatches.map((borrower) => (
              <button
                className="borrower-result"
                key={borrower.id}
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => selectBorrower(borrower)}
              >
                <strong>{borrower.fullName}</strong>
                <span>{borrower.email}{borrower.studentOrStaffCode ? ` · ${borrower.studentOrStaffCode}` : ''} · {borrower.role}</span>
              </button>
            ))}
            {borrowerMatches.length === 0 && <p className="muted">No active student or lecturer matched this search.</p>}
          </div>
        )}
        {selectedBorrower && <p className="notice" role="status">Selected: {selectedBorrower.fullName} ({selectedBorrower.email})</p>}
        {!selectedBorrower && borrowerSearch.trim().length > 0 && borrowerSearch.trim().length < 2 && <p className="muted">Enter at least 2 characters to search.</p>}
        <div className="scanner-panel">
          <BarcodeInput value={barcode} onChange={setBarcode} onScan={(value) => void scan(value)} />
          <BarcodeScanner onScan={(value) => void scan(value)} />
          <p className="muted">Copies on hold can only be borrowed by the member whose READY reservation is active.</p>
        </div>
        <div className="table-wrap"><table><thead><tr><th>Title</th><th>Barcode</th><th>Location</th><th></th></tr></thead><tbody>
          {copies.map((copy) => <tr key={copy.id}><td>{copy.book?.title || copy.bookId}</td><td>{copy.barcode}</td><td>{copy.shelfLocation || '-'}</td><td><button className="btn danger small" type="button" disabled={saving} onClick={() => setCopies((current) => current.filter((item) => item.id !== copy.id))}>Remove</button></td></tr>)}
        </tbody></table>{copies.length === 0 && <div className="empty">Scan available copies to add them to this loan.</div>}</div>
        <form onSubmit={(event) => void submit(event)}><button className="btn" type="submit" disabled={saving || !selectedBorrower || copies.length === 0}>{saving ? 'Creating...' : `Create borrow (${copies.length} copies)`}</button></form>
      </section>
    </div></Navbar>
  )
}
