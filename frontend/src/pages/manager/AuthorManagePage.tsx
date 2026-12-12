import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import ConfirmDialog from '../../components/ConfirmDialog'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import { getErrorMessage } from '../../api/apiError'
import { authorApi } from '../../api/authorApi'
import type { Author } from '../../types'

interface AuthorForm {
  name: string
  nationality: string
  birthYear: string
  bio: string
}

const emptyForm: AuthorForm = { name: '', nationality: '', birthYear: '', bio: '' }

export default function AuthorManagePage() {
  const [rows, setRows] = useState<Author[]>([])
  const [form, setForm] = useState<AuthorForm>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Author | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setRows(await authorApi.list())
      setError('')
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    authorApi.list()
      .then((authors) => { if (active) setRows(authors) })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const startEdit = (author: Author) => {
    setEditingId(author.id)
    setForm({
      name: author.name,
      nationality: author.nationality || '',
      birthYear: author.birthYear?.toString() || '',
      bio: author.bio || '',
    })
    setNotice('')
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (editingId) {
        await authorApi.update(editingId, {
          name: form.name.trim(),
          nationality: form.nationality.trim() || null,
          birthYear: form.birthYear ? Number(form.birthYear) : null,
          bio: form.bio.trim() || null,
        })
        setNotice('Author updated.')
      } else {
        await authorApi.create({
          name: form.name.trim(),
          nationality: form.nationality.trim() || undefined,
          birthYear: form.birthYear ? Number(form.birthYear) : undefined,
          bio: form.bio.trim() || undefined,
        })
        setNotice('Author created.')
      }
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
      await authorApi.remove(deleteTarget.id)
      setDeleteTarget(null)
      setNotice('Author deleted.')
      if (editingId === deleteTarget.id) resetForm()
      await load()
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
    } finally {
      setDeleting(false)
    }
  }

  return <Navbar><div className="page">
    <div className="page-head"><div><h1>Author Management</h1><p>Create, edit and remove library authors.</p></div></div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {error && <ErrorMessage message={error} onRetry={() => void load()} />}
    <form className="card card-pad manager-book-form" onSubmit={(event) => void submit(event)}>
      <h2>{editingId ? 'Edit author' : 'Add an author'}</h2>
      <div className="form-grid">
        <label>Name<input required maxLength={150} disabled={saving} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
        <label>Nationality<input maxLength={100} disabled={saving} value={form.nationality} onChange={(event) => setForm({ ...form, nationality: event.target.value })} /></label>
        <label>Birth year<input type="number" min="1000" max={new Date().getFullYear()} disabled={saving} value={form.birthYear} onChange={(event) => setForm({ ...form, birthYear: event.target.value })} /></label>
        <label className="full">Biography<textarea maxLength={2000} disabled={saving} value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} /></label>
      </div>
      <div className="form-actions">
        <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Add author'}</button>
        {editingId && <button className="btn secondary" type="button" disabled={saving} onClick={resetForm}>Cancel edit</button>}
      </div>
    </form>
    <section className="card table-wrap">
      {loading ? <Loading label="Loading authors..." /> : <table>
        <thead><tr><th>Name</th><th>Nationality</th><th>Birth year</th><th>Actions</th></tr></thead>
        <tbody>{rows.map((author) => <tr key={author.id}>
          <td>{author.name}</td><td>{author.nationality || '-'}</td><td>{author.birthYear || '-'}</td>
          <td className="table-actions">
            <button className="btn secondary small" type="button" disabled={saving || deleting} onClick={() => startEdit(author)}>Edit</button>
            <button className="btn danger small" type="button" disabled={deleting} onClick={() => setDeleteTarget(author)}>Delete</button>
          </td>
        </tr>)}</tbody>
      </table>}
      {!loading && rows.length === 0 && !error && <div className="empty">No authors found.</div>}
    </section>
    <ConfirmDialog
      open={deleteTarget !== null}
      title="Delete author?"
      message={deleteTarget ? `Delete "${deleteTarget.name}"? Authors linked to active books cannot be deleted.` : ''}
      confirmText={deleting ? 'Deleting...' : 'Delete'}
      danger
      confirmDisabled={deleting}
      onConfirm={() => void remove()}
      onCancel={() => { if (!deleting) setDeleteTarget(null) }}
    />
  </div></Navbar>
}
