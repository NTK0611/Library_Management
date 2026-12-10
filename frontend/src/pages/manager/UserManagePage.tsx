import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import Pagination from '../../components/Pagination'
import { userApi, type UserProfile } from '../../api/userApi'

const PAGE_SIZE = 20

export default function UserManagePage() {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [role, setRole] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'STUDENT', phone: '' })
  const load = async (targetPage = page) => {
    try {
      setError('')
      const result = await userApi.list({ keyword, role: role || undefined, page: targetPage, limit: PAGE_SIZE })
      setUsers(result.items)
      setTotal(result.total)
      setPage(targetPage)
    }
    catch { setError('Unable to load users. Manager access is required.') }
  }
  useEffect(() => {
    let active = true
    userApi.list({ page: 1, limit: PAGE_SIZE })
      .then((result) => { if (active) { setUsers(result.items); setTotal(result.total) } })
      .catch(() => { if (active) setError('Unable to load users. Manager access is required.') })
    return () => { active = false }
  }, [])
  const search = () => {
    setPage(1)
    void userApi.list({ keyword, role: role || undefined, page: 1, limit: PAGE_SIZE })
      .then((result) => { setUsers(result.items); setTotal(result.total); setError('') })
      .catch(() => setError('Unable to load users. Manager access is required.'))
  }
  const changePage = (nextPage: number) => {
    setPage(nextPage)
    void userApi.list({ keyword, role: role || undefined, page: nextPage, limit: PAGE_SIZE })
      .then((result) => { setUsers(result.items); setTotal(result.total); setError('') })
      .catch(() => setError('Unable to load users. Manager access is required.'))
  }
  const create = async (event: FormEvent) => {
    event.preventDefault()
    try {
      await userApi.create(form)
      setForm({ fullName: '', email: '', password: '', role: 'STUDENT', phone: '' })
      setNotice('User created successfully.')
      await load(1)
    } catch { setError('Unable to create user. Check the email and ensure the password has at least 8 characters.') }
  }
  const toggleStatus = async (user: UserProfile) => {
    try { await userApi.updateStatus(user.id, user.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED'); await load() }
    catch { setError('Unable to update user status.') }
  }
  return <Navbar><div className="page">
    <div className="page-head"><div><h1>User Management</h1><p>Create member accounts and manage account access.</p></div></div>
    {notice && <p className="notice">{notice}</p>}{error && <p className="error">{error}</p>}
    <form className="card card-pad manager-book-form" onSubmit={create}>
      <h2>Create a user</h2><div className="form-grid">
        <label>Full name<input required minLength={2} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label>
        <label>Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        <label>Password<input required type="password" minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
        <label>Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option value="STUDENT">Student</option><option value="LECTURER">Lecturer</option><option value="LIBRARIAN">Librarian</option><option value="MANAGER">Manager</option></select></label>
        <label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
      </div><button className="btn" type="submit">Create user</button>
    </form>
    <div className="toolbar card card-pad"><input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Search name or email" /><select value={role} onChange={(event) => setRole(event.target.value)}><option value="">All roles</option><option>STUDENT</option><option>LECTURER</option><option>LIBRARIAN</option><option>MANAGER</option></select><button className="btn" type="button" onClick={search}>Search</button></div>
    <section className="card table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td>{user.fullName}</td><td>{user.email}</td><td>{user.role}</td><td>{user.status || 'ACTIVE'}</td><td><button className="btn secondary small" type="button" onClick={() => void toggleStatus(user)}>{user.status === 'LOCKED' ? 'Unlock' : 'Lock'}</button></td></tr>)}</tbody></table>{users.length === 0 && <div className="empty">No users found.</div>}</section>
    <Pagination page={page} pageSize={PAGE_SIZE} totalItems={total} onPageChange={changePage} itemLabel="users" />
  </div></Navbar>
}
