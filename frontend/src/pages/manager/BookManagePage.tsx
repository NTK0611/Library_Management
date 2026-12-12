import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import ConfirmDialog from '../../components/ConfirmDialog'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import MultiSelect from '../../components/MultiSelect'
import Pagination from '../../components/Pagination'
import { getErrorMessage } from '../../api/apiError'
import { authorApi } from '../../api/authorApi'
import { bookApi } from '../../api/bookApi'
import { categoryApi } from '../../api/categoryApi'
import type { Author, Book, Category } from '../../types'
import { getAssetUrl } from '../../utils/assetUrl'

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
  const [deleteTarget, setDeleteTarget] = useState<Book | null>(null)
  const [cover, setCover] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const coverInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = async (targetPage = page) => {
    setLoading(true)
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
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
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
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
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
    setCoverPreview(null)
    if (coverInput.current) coverInput.current.value = ''
  }

  const resetForm = () => {
    setEditing(null)
    setForm(emptyForm)
    setCover(null)
    setCoverPreview(null)
    if (coverInput.current) coverInput.current.value = ''
  }

  useEffect(() => {
    if (!coverPreview) return
    return () => URL.revokeObjectURL(coverPreview)
  }, [coverPreview])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const isbn = form.isbn.trim()
    if (isbn.length < 10 || isbn.length > 20) {
      setError('ISBN must contain 10 to 20 characters.')
      return
    }
    if (form.categoryIds.length === 0 || form.authorIds.length === 0) {
      setError('Select at least one category and one author.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        isbn,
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
    } catch (submitError) {
      setError(getErrorMessage(submitError))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      await bookApi.remove(deleteTarget.id)
      setDeleteTarget(null)
      await load()
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
    } finally {
      setDeleting(false)
    }
  }

  const editingBook = rows.find((book) => book.id === editing)
  const previewUrl = coverPreview ?? (editingBook?.coverImageUrl ? getAssetUrl(editingBook.coverImageUrl) : undefined)

  return (
    <Navbar>
      <div className="page">
        <div className="page-head"><div><h1>Book Management</h1><p>Create and update books, authors, categories and cover images.</p></div></div>
        {error && <ErrorMessage message={error} onRetry={() => void load()} />}
        <form className="card card-pad manager-book-form" onSubmit={submit}>
          <h2>{editing ? 'Edit book' : 'Add a book'}</h2>
          <div className="form-grid">
            <label>ISBN<input required minLength={10} maxLength={20} aria-describedby="isbn-help" disabled={saving} value={form.isbn} onChange={(event) => setForm({ ...form, isbn: event.target.value })} /></label>
            <label>Title<input required maxLength={255} disabled={saving} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
            <label>Publisher<input disabled={saving} value={form.publisher} onChange={(event) => setForm({ ...form, publisher: event.target.value })} /></label>
            <label>Publication year<input type="number" min="0" disabled={saving} value={form.publishYear} onChange={(event) => setForm({ ...form, publishYear: event.target.value })} /></label>
            <label>Language<select disabled={saving} value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })}><option>Tiếng Việt</option><option>Tiếng Anh</option><option>Song ngữ</option></select></label>
            <label>Cover image<input ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp" disabled={saving} onChange={(event) => {
              const file = event.target.files?.[0] || null
              setCover(file)
              setCoverPreview(file ? URL.createObjectURL(file) : null)
            }} /></label>
            <p className="muted full" id="isbn-help">Enter an ISBN between 10 and 20 characters.</p>
            {previewUrl && <div className="full"><img className="cover-preview" src={previewUrl} alt="Book cover preview" /></div>}
            <label className="full">Description<textarea disabled={saving} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
            <MultiSelect label="Categories" disabled={saving} options={categories.map((item) => ({ id: item.id, label: item.name }))} value={form.categoryIds} onChange={(categoryIds) => setForm({ ...form, categoryIds })} />
            <MultiSelect label="Authors" disabled={saving} options={authors.map((item) => ({ id: item.id, label: item.name }))} value={form.authorIds} onChange={(authorIds) => setForm({ ...form, authorIds })} />
          </div>
          <div className="form-actions">
            <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Create book'}</button>
            {editing && <button className="btn secondary" type="button" onClick={resetForm}>Cancel edit</button>}
          </div>
        </form>

        <div className="toolbar card card-pad"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or ISBN" /><button className="btn" type="button" onClick={() => void load(1)}>Search</button></div>
        <section className="card table-wrap">{loading ? <Loading label="Loading books..." /> : <table><thead><tr><th>ISBN</th><th>Title</th><th>Categories</th><th>Authors</th><th>Actions</th></tr></thead><tbody>
          {rows.map((book) => <tr key={book.id}><td>{book.isbn}</td><td>{book.title}</td><td>{book.bookCategories?.map((entry) => entry.category.name).join(', ') || '-'}</td><td>{book.bookAuthors?.map((entry) => entry.author.name).join(', ') || '-'}</td><td className="table-actions"><button className="btn secondary small" type="button" disabled={saving || deleting} onClick={() => startEdit(book)}>Edit</button><button className="btn danger small" type="button" disabled={deleting} onClick={() => setDeleteTarget(book)}>Delete</button></td></tr>)}
        </tbody></table>}{!loading && rows.length === 0 && <div className="empty">No books found.</div>}</section>
        <Pagination page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={(nextPage) => void load(nextPage)} itemLabel="books" />
        <ConfirmDialog
          open={deleteTarget !== null}
          title="Delete book?"
          message={deleteTarget ? `Delete "${deleteTarget.title}"? Books with active loans cannot be deleted.` : ''}
          confirmText={deleting ? 'Deleting...' : 'Delete'}
          danger
          confirmDisabled={deleting}
          onConfirm={() => void remove()}
          onCancel={() => { if (!deleting) setDeleteTarget(null) }}
        />
      </div>
    </Navbar>
  )
}
