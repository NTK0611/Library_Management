import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import ConfirmDialog from '../../components/ConfirmDialog'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import { getErrorMessage } from '../../api/apiError'
import { categoryApi } from '../../api/categoryApi'
import type { Category } from '../../types'

interface CategoryForm {
  name: string
  description: string
}

const emptyForm: CategoryForm = { name: '', description: '' }

export default function CategoryManagePage() {
  const [rows, setRows] = useState<Category[]>([])
  const [form, setForm] = useState<CategoryForm>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setRows(await categoryApi.list())
      setError('')
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    categoryApi.list()
      .then((categories) => { if (active) setRows(categories) })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const startEdit = (category: Category) => {
    setEditingId(category.id)
    setForm({ name: category.name, description: category.description || '' })
    setNotice('')
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (editingId) {
        await categoryApi.update(editingId, { name: form.name.trim(), description: form.description.trim() || null })
        setNotice('Category updated.')
      } else {
        await categoryApi.create({ name: form.name.trim(), description: form.description.trim() || undefined })
        setNotice('Category created.')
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
      await categoryApi.remove(deleteTarget.id)
      setDeleteTarget(null)
      setNotice('Category deleted.')
      if (editingId === deleteTarget.id) resetForm()
      await load()
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
    } finally {
      setDeleting(false)
    }
  }

  return <Navbar><div className="page">
    <div className="page-head"><div><h1>Category Management</h1><p>Create, edit and remove book categories.</p></div></div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {error && <ErrorMessage message={error} onRetry={() => void load()} />}
    <form className="card card-pad toolbar" onSubmit={(event) => void submit(event)}>
      <input required minLength={2} maxLength={100} disabled={saving} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Category name" aria-label="Category name" />
      <input maxLength={1000} disabled={saving} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Description" aria-label="Category description" />
      <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Add category'}</button>
      {editingId && <button className="btn secondary" type="button" disabled={saving} onClick={resetForm}>Cancel edit</button>}
    </form>
    <section className="card table-wrap">
      {loading ? <Loading label="Loading categories..." /> : <table>
        <thead><tr><th>Name</th><th>Slug</th><th>Description</th><th>Actions</th></tr></thead>
        <tbody>{rows.map((category) => <tr key={category.id}>
          <td>{category.name}</td><td>{category.slug}</td><td>{category.description || '-'}</td>
          <td className="table-actions">
            <button className="btn secondary small" type="button" disabled={saving || deleting} onClick={() => startEdit(category)}>Edit</button>
            <button className="btn danger small" type="button" disabled={deleting} onClick={() => setDeleteTarget(category)}>Delete</button>
          </td>
        </tr>)}</tbody>
      </table>}
      {!loading && rows.length === 0 && !error && <div className="empty">No categories found.</div>}
    </section>
    <ConfirmDialog
      open={deleteTarget !== null}
      title="Delete category?"
      message={deleteTarget ? `Delete "${deleteTarget.name}"? Categories linked to active books cannot be deleted.` : ''}
      confirmText={deleting ? 'Deleting...' : 'Delete'}
      danger
      confirmDisabled={deleting}
      onConfirm={() => void remove()}
      onCancel={() => { if (!deleting) setDeleteTarget(null) }}
    />
  </div></Navbar>
}
