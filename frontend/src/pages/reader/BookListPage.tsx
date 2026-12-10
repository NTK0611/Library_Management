import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import BookCard from '../../components/BookCard'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Pagination from '../../components/Pagination'
import SearchBar from '../../components/SearchBar'
import { bookApi, type BookFilters } from '../../api/bookApi'
import { categoryApi } from '../../api/categoryApi'
import { authorApi } from '../../api/authorApi'
import type { Author, Book, Category } from '../../types'

const PAGE_SIZE = 12

export default function BookListPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [authors, setAuthors] = useState<Author[]>([])
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [authorId, setAuthorId] = useState('')
  const [publishYear, setPublishYear] = useState('')
  const [language, setLanguage] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [filters, setFilters] = useState<BookFilters>({ page: 1, limit: PAGE_SIZE })
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(()=>{
    let active=true
    Promise.all([categoryApi.list(), authorApi.list()])
      .then(([cats, authorList])=>{if(active){setCategories(cats);setAuthors(authorList)}})
      .catch(()=>{if(active)setError('Unable to load catalog filters.')})
    return()=>{active=false}
  },[])

  useEffect(() => {
    let active = true
    bookApi.list(filters)
      .then((result) => {
        if (!active) return
        setBooks(result.items)
        setTotal(result.total)
        setError('')
      })
      .catch(() => {
        if (active) setError('Unable to load the book catalog.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [filters])

  const applyFilters = () => {
    setError('')
    setLoading(true)
    setFilters({
      keyword: search.trim() || undefined,
      categoryId: categoryId || undefined,
      authorId: authorId || undefined,
      publishYear: publishYear ? Number(publishYear) : undefined,
      language: language || undefined,
      availableOnly,
      page: 1,
      limit: PAGE_SIZE,
    })
  }

  const changePage = (page: number) => {
    setLoading(true)
    setFilters((current) => ({ ...current, page }))
  }

  return <Navbar><div className="page">
    <div className="page-head"><div><h1>Book Catalog</h1><p>Search and filter library resources</p></div></div>
    <div className="toolbar card card-pad">
      <SearchBar value={search} onChange={setSearch} onSearch={applyFilters} placeholder="Title, ISBN or publisher" label="Search the catalog" />
      <select aria-label="Filter by category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}><option value="">All categories</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
      <select aria-label="Filter by author" value={authorId} onChange={(event) => setAuthorId(event.target.value)}><option value="">All authors</option>{authors.map((author) => <option key={author.id} value={author.id}>{author.name}</option>)}</select>
      <input aria-label="Filter by publication year" type="number" min="0" value={publishYear} onChange={(event) => setPublishYear(event.target.value)} placeholder="Publication year" />
      <select aria-label="Filter by language" value={language} onChange={(event) => setLanguage(event.target.value)}><option value="">All languages</option><option>Tiếng Việt</option><option>Tiếng Anh</option><option>Song ngữ</option></select>
      <label className="availability-filter"><input type="checkbox" checked={availableOnly} onChange={(event) => setAvailableOnly(event.target.checked)} /> Available copies only</label>
      <button className="btn secondary" onClick={applyFilters} type="button" disabled={loading}>Apply filters</button>
    </div>
    {error && <ErrorMessage message={error} onRetry={() => { setLoading(true); setFilters((current) => ({ ...current })) }} />}
    {loading && <Loading label="Loading books..." />}
    {!loading && !error && books.length === 0 && <div className="card empty">No books found.</div>}
    {!loading && books.length > 0 && <>
      <div className="book-grid">{books.map((book) => <BookCard key={book.id} book={book} />)}</div>
      <Pagination page={filters.page ?? 1} pageSize={PAGE_SIZE} totalItems={total} onPageChange={changePage} itemLabel="books" />
    </>}
  </div></Navbar>
}
