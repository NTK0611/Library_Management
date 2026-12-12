import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import { getErrorMessage } from '../../api/apiError'
import { bookApi } from '../../api/bookApi'
import api from '../../api/axiosClient'
import { useAuth } from '../../context/useAuth'
import { getAssetUrl } from '../../utils/assetUrl'
import type { Book } from '../../types'

export default function BookDetailPage() {
  const { user } = useAuth()
  const { id } = useParams()
  const [loadedBook, setLoadedBook] = useState<{ id: string; book: Book } | null>(null)
  const [loadedId, setLoadedId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [reserving, setReserving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    if (!id) return

    bookApi.get(id)
      .then((result) => { if (active) { setLoadedBook({ id, book: result }); setError(''); setLoadedId(id) } })
      .catch((loadError: unknown) => { if (active) { setError(getErrorMessage(loadError)); setLoadedId(id) } })
    return () => { active = false }
  }, [id, reloadKey])

  const reserve = async () => {
    if (!id) return
    setReserving(true)
    setError('')
    setNotice('')
    try {
      await api.post('/reservations', { bookId: id })
      setNotice('Reservation created successfully.')
    } catch (reserveError) {
      setError(getErrorMessage(reserveError))
    } finally {
      setReserving(false)
    }
  }

  const book = loadedBook && loadedBook.id === id ? loadedBook.book : null
  const breadcrumb = <nav aria-label="Breadcrumb"><ol className="breadcrumb"><li><Link to="/books">Books</Link></li><li aria-current="page">{book?.title || 'Book details'}</li></ol></nav>

  if (!id) return <Navbar><div className="page">{breadcrumb}<ErrorMessage message="Book identifier is missing." /></div></Navbar>
  if (loadedId !== id) return <Navbar><div className="page">{breadcrumb}<Loading label="Loading book details..." /></div></Navbar>
  if (error && loadedId === id && !book) return <Navbar><div className="page">{breadcrumb}<ErrorMessage message={error} onRetry={() => { setError(''); setLoadedId(null); setReloadKey((key) => key + 1) }} /></div></Navbar>
  if (!book) return <Navbar><div className="page">{breadcrumb}<ErrorMessage message="Book information is unavailable." /></div></Navbar>

  const categories = book.bookCategories?.map((entry) => entry.category.name).join(', ') || '-'
  const authors = book.bookAuthors?.map((entry) => entry.author.name).join(', ') || '-'
  const available = book.availableCopies ?? book.copies?.filter((copy) => copy.availabilityStatus === 'AVAILABLE').length ?? 0
  const canReserve = (user?.role === 'STUDENT' || user?.role === 'LECTURER') && available === 0

  return <Navbar><div className="page">
    {breadcrumb}
    <section className="card card-pad">
      <div className="page-head"><div><h1>{book.title}</h1><p>{authors}</p></div>{canReserve && <button className="btn" disabled={reserving} onClick={() => void reserve()} type="button">{reserving ? 'Reserving...' : 'Reserve'}</button>}</div>
      {error && <ErrorMessage message={error} />}
      {notice && <p className="notice" role="status">{notice}</p>}
      {book.coverImageUrl && <img className="book-detail-cover" src={getAssetUrl(book.coverImageUrl)} crossOrigin={book.coverImageUrl.startsWith('/uploads/') ? 'anonymous' : undefined} alt={`Cover of ${book.title}`} />}
      <p>{book.description || 'No description available.'}</p>
      <div className="form-grid" style={{ marginTop: 20 }}>
        <p><strong>ISBN:</strong> {book.isbn}</p><p><strong>Publisher:</strong> {book.publisher || '-'}</p>
        <p><strong>Year:</strong> {book.publishYear || '-'}</p><p><strong>Language:</strong> {book.language}</p>
        <p><strong>Categories:</strong> {categories}</p><p><strong>Copies:</strong> {available}/{book.totalCopies ?? book.copies?.length ?? 0} available</p>
      </div>
    </section>
  </div></Navbar>
}
