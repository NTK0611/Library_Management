import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import ConfirmDialog from '../../components/ConfirmDialog'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import { getErrorMessage } from '../../api/apiError'
import { userApi, type UserProfile } from '../../api/userApi'
import { useAuth } from '../../context/useAuth'
import type { Role } from '../../types'

const PAGE_SIZE = 20
const USER_ROLES: Role[] = ['STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER']

interface UserFilters {
  keyword: string
  role: string
}

export default function UserManagePage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<UserProfile[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [role, setRole] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingUser, setSavingUser] = useState(false)
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null)
  const [savingStatusId, setSavingStatusId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null)
  const [roleDrafts, setRoleDrafts] = useState<Record<string, Role>>({})
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'STUDENT' as Role, phone: '' })

  const load = useCallback(async (targetPage: number, filters: UserFilters) => {
    setLoading(true)
    try {
      const result = await userApi.list({
        keyword: filters.keyword || undefined,
        role: filters.role || undefined,
        page: targetPage,
        limit: PAGE_SIZE,
      })
      setUsers(result.items)
      setTotal(result.total)
      setPage(targetPage)
      setError('')
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    userApi.list({ page: 1, limit: PAGE_SIZE })
      .then((result) => {
        if (active) {
          setUsers(result.items)
          setTotal(result.total)
        }
      })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const filters = (): UserFilters => ({ keyword: keyword.trim(), role })

  const create = async (event: FormEvent) => {
    event.preventDefault()
    setSavingUser(true)
    setError('')
    setNotice('')
    try {
      await userApi.create({ ...form, fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim() || undefined })
      setForm({ fullName: '', email: '', password: '', role: 'STUDENT', phone: '' })
      setNotice('User created successfully.')
      await load(1, filters())
    } catch (createError) {
      setError(getErrorMessage(createError))
    } finally {
      setSavingUser(false)
    }
  }

  const toggleStatus = async (target: UserProfile) => {
    setSavingStatusId(target.id)
    setError('')
    try {
      await userApi.updateStatus(target.id, target.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED')
      setNotice(`Account ${target.status === 'LOCKED' ? 'unlocked' : 'locked'}.`)
      await load(page, filters())
    } catch (statusError) {
      setError(getErrorMessage(statusError))
    } finally {
      setSavingStatusId(null)
    }
  }

  const saveRole = async (target: UserProfile) => {
    const nextRole = roleDrafts[target.id] ?? target.role
    if (nextRole === target.role) return
    setSavingRoleId(target.id)
    setError('')
    try {
      await userApi.updateRole(target.id, nextRole)
      setRoleDrafts((current) => { const next = { ...current }; delete next[target.id]; return next })
      setNotice('User role updated.')
      await load(page, filters())
    } catch (roleError) {
      setError(getErrorMessage(roleError))
    } finally {
      setSavingRoleId(null)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      await userApi.remove(deleteTarget.id)
      setDeleteTarget(null)
      setNotice('User account soft-deleted.')
      await load(users.length === 1 && page > 1 ? page - 1 : page, filters())
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
    } finally {
      setDeleting(false)
    }
  }

  const changePage = (nextPage: number) => { void load(nextPage, filters()) }

  return <Navbar><div className="page">
    <div className="page-head"><div><h1>User Management</h1><p>Create accounts, update roles and manage access.</p></div></div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {error && <ErrorMessage message={error} onRetry={() => void load(page, filters())} />}
    <form className="card card-pad manager-book-form" onSubmit={(event) => void create(event)}>
      <h2>Create a user</h2><div className="form-grid">
        <label>Full name<input required minLength={2} maxLength={150} disabled={savingUser} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label>
        <label>Email<input required type="email" disabled={savingUser} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        <label>Password<input required type="password" minLength={8} maxLength={100} disabled={savingUser} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
        <label>Role<select disabled={savingUser} value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as Role })}>{USER_ROLES.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>Phone<input maxLength={20} disabled={savingUser} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
      </div>
      <button className="btn" type="submit" disabled={savingUser}>{savingUser ? 'Creating...' : 'Create user'}</button>
    </form>
    <div className="toolbar card card-pad">
      <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Search name or email" aria-label="Search users by name or email" />
      <select value={role} onChange={(event) => setRole(event.target.value)} aria-label="Filter users by role"><option value="">All roles</option>{USER_ROLES.map((item) => <option key={item} value={item}>{item}</option>)}</select>
      <button className="btn" type="button" disabled={loading} onClick={() => void load(1, filters())}>Search</button>
    </div>
    <section className="card table-wrap">
      {loading ? <Loading label="Loading users..." /> : <table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{users.map((target) => {
          const roleValue = roleDrafts[target.id] ?? target.role
          const self = target.id === currentUser?.id
          return <tr key={target.id}>
            <td>{target.fullName}</td><td>{target.email}</td>
            <td>
              <div className="table-actions">
                <select aria-label={`Role for ${target.fullName}`} value={roleValue} disabled={self || savingRoleId === target.id} onChange={(event) => setRoleDrafts((current) => ({ ...current, [target.id]: event.target.value as Role }))}>
                  {USER_ROLES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
                {roleValue !== target.role && <button className="btn small" type="button" disabled={savingRoleId === target.id} onClick={() => void saveRole(target)}>{savingRoleId === target.id ? 'Saving...' : 'Save role'}</button>}
              </div>
            </td>
            <td><StatusBadge status={target.status ?? 'ACTIVE'} /></td>
            <td className="table-actions">
              <button className="btn secondary small" type="button" disabled={self || savingStatusId === target.id} onClick={() => void toggleStatus(target)}>
                {savingStatusId === target.id ? 'Saving...' : target.status === 'LOCKED' ? 'Unlock' : 'Lock'}
              </button>
              <button className="btn danger small" type="button" disabled={self || deleting} onClick={() => setDeleteTarget(target)}>Delete</button>
            </td>
          </tr>
        })}</tbody>
      </table>}
      {!loading && users.length === 0 && !error && <div className="empty">No users found.</div>}
    </section>
    <Pagination page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={changePage} itemLabel="users" />
    <ConfirmDialog
      open={deleteTarget !== null}
      title="Soft-delete user?"
      message={deleteTarget ? `Soft-delete ${deleteTarget.fullName} (${deleteTarget.email})? Users with active loans or unpaid fines cannot be deleted.` : ''}
      confirmText={deleting ? 'Deleting...' : 'Soft-delete'}
      danger
      confirmDisabled={deleting}
      onConfirm={() => void remove()}
      onCancel={() => { if (!deleting) setDeleteTarget(null) }}
    />
  </div></Navbar>
}
