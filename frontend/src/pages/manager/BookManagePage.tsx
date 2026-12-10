import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import MultiSelect from '../../components/MultiSelect'
import Pagination from '../../components/Pagination'
import { authorApi } from '../../api/authorApi'
import { bookApi } from '../../api/bookApi'
import { categoryApi } from '../../api/categoryApi'
import type { Author, Book, Category } from '../../types'

interface BookForm {
  isbn: string
  title: string
  publisher: string
  publishYear: string
  language: string
  description: string
  categoryIds: string[]
  authorIds: string[]
}

const emptyForm: BookForm = {
  isbn: '', title: '', publisher: '', publishYear: '', language: 'Tiếng Việt',
  description: '', categoryIds: [], authorIds: [],
}
const PAGE_SIZE = 20

export default function BookManagePage() {
  const [rows, setRows] = useState<Book[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [categories, setCategories] = useState<Category[]>([])
  const [authors, setAuthors] = useState<Author[]>([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState<BookForm>(emptyForm)
  const [editing, setEditing] = useState<string | null>(null)
  const [cover, setCover] = useState<File | null>(null)
  const coverInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async (targetPage = page) => {
    try {
      setError('')
      const [books, categoryList, authorList] = await Promise.all([
        bookApi.list({ keyword: search, page: targetPage, limit: PAGE_SIZE }),
        categoryApi.list(),
        authorApi.list(),
      ])
      setRows(books.items)
      setTotal(books.total)
      setPage(targetPage)
      setCategories(categoryList)
      setAuthors(authorList)
    } catch {
      setError('Unable to load books and selection lists.')
    }
  }

  useEffect(() => {
    let active = true
    Promise.all([bookApi.list({ page: 1, limit: PAGE_SIZE }), categoryApi.list(), authorApi.list()])
      .then(([books, categoryList, authorList]) => {
        if (!active) return
        setRows(books.items)
        setTotal(books.total)
        setCategories(categoryList)
        setAuthors(authorList)
      })
      .catch(() => { if (active) setError('Unable to load books and selection lists.') })
    return () => { active = false }
  }, [])

  const startEdit = (book: Book) => {
    setEditing(book.id)
    setForm({
      isbn: book.isbn,
      title: book.title,
      publisher: book.publisher || '',
      publishYear: book.publishYear?.toString() || '',
      language: book.language || 'Tiếng Việt',
      description: book.description || '',
      categoryIds: book.bookCategories?.map((entry) => entry.category.id) || [],
      authorIds: book.bookAuthors?.map((entry) => entry.author.id) || [],
    })
    setCover(null)
    if (coverInput.current) coverInput.current.value = ''
  }

  const resetForm = () => {
    setEditing(null)
    setForm(emptyForm)
    setCover(null)
    if (coverInput.current) coverInput.current.value = ''
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (form.categoryIds.length === 0 || form.authorIds.length === 0) {
      setError('Select at least one category and one author.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        isbn: form.isbn.trim(),
        title: form.title.trim(),
        publisher: form.publisher.trim() || undefined,
        publishYear: form.publishYear ? Number(form.publishYear) : undefined,
        language: form.language,
        description: form.description.trim() || undefined,
        categoryIds: form.categoryIds,
        authorIds: form.authorIds,
      }
      const saved = editing ? await bookApi.update(editing, payload) : await bookApi.create(payload)
      if (cover) await bookApi.uploadCover(saved.id, cover)
      resetForm()
      await load()
    } catch {
      setError('Unable to save the book. Check the ISBN and selected categories and authors.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id: string) => {
    if (!window.confirm('Delete this book?')) return
    try {
      await bookApi.remove(id)
      await load()
    } catch {
      setError('Unable to delete the book. It may have active loans.')
    }
  }

  return (
    <Navbar>
      <div className="page">
        <div className="page-head"><div><h1>Book Management</h1><p>Create and update books, authors, categories and cover images.</p></div></div>
        {error && <p className="error">{error}</p>}
        <form className="card card-pad manager-book-form" onSubmit={submit}>
          <h2>{editing ? 'Edit book' : 'Add a book'}</h2>
          <div className="form-grid">
            <label>ISBN<input required value={form.isbn} onChange={(event) => setForm({ ...form, isbn: event.target.value })} /></label>
            <label>Title<input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
            <label>Publisher<input value={form.publisher} onChange={(event) => setForm({ ...form, publisher: event.target.value })} /></label>
            <label>Publication year<input type="number" min="0" value={form.publishYear} onChange={(event) => setForm({ ...form, publishYear: event.target.value })} /></label>
            <label>Language<select value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })}><option>Tiếng Việt</option><option>Tiếng Anh</option><option>Song ngữ</option></select></label>
            <label>Cover image<input ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setCover(event.target.files?.[0] || null)} /></label>
            <label className="full">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
            <MultiSelect label="Categories" options={categories.map((item) => ({ id: item.id, label: item.name }))} value={form.categoryIds} onChange={(categoryIds) => setForm({ ...form, categoryIds })} />
            <MultiSelect label="Authors" options={authors.map((item) => ({ id: item.id, label: item.name }))} value={form.authorIds} onChange={(authorIds) => setForm({ ...form, authorIds })} />
          </div>
          <div className="form-actions">
            <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Create book'}</button>
            {editing && <button className="btn secondary" type="button" onClick={resetForm}>Cancel edit</button>}
          </div>
        </form>

        <div className="toolbar card card-pad"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or ISBN" /><button className="btn" type="button" onClick={() => void load(1)}>Search</button></div>
        <section className="card table-wrap"><table><thead><tr><th>ISBN</th><th>Title</th><th>Categories</th><th>Authors</th><th>Actions</th></tr></thead><tbody>
          {rows.map((book) => <tr key={book.id}><td>{book.isbn}</td><td>{book.title}</td><td>{book.bookCategories?.map((entry) => entry.category.name).join(', ') || '-'}</td><td>{book.bookAuthors?.map((entry) => entry.author.name).join(', ') || '-'}</td><td className="table-actions"><button className="btn secondary small" type="button" onClick={() => startEdit(book)}>Edit</button><button className="btn danger small" type="button" onClick={() => void remove(book.id)}>Delete</button></td></tr>)}
        </tbody></table>{rows.length === 0 && <div className="empty">No books found.</div>}</section>
        <Pagination page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={(nextPage) => void load(nextPage)} itemLabel="books" />
      </div>
    </Navbar>
  )
}
