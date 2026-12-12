import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import { getErrorMessage } from '../../api/apiError'
import { userApi, type UserProfile } from '../../api/userApi'
import { useAuth } from '../../context/useAuth'

export default function ProfilePage() {
  const { updateUser } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [form, setForm] = useState({ fullName: '', phone: '', address: '', currentPassword: '', newPassword: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    let active = true
    void userApi.getProfile().then((user) => {
      if (active) {
        setProfile(user)
        setForm((current) => ({ ...current, fullName: user.fullName, phone: user.phone || '', address: user.address || '' }))
        setError('')
      }
    }).catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const updated = await userApi.updateProfile({
        fullName: form.fullName,
        phone: form.phone || null,
        address: form.address || null,
        currentPassword: form.currentPassword || undefined,
        newPassword: form.newPassword || undefined,
      })
      setProfile(updated)
      updateUser(updated)
      setForm((current) => ({ ...current, currentPassword: '', newPassword: '' }))
      setNotice('Profile updated successfully.')
      setError('')
    } catch (updateError) { setError(getErrorMessage(updateError)) }
    finally { setSaving(false) }
  }
  return <Navbar><div className="page"><div className="page-head"><div><h1>My Profile</h1><p>Update your contact details and password.</p></div></div>
    {notice && <p className="notice" role="status">{notice}</p>}{error && <ErrorMessage message={error} />}
    {loading ? <Loading label="Loading profile..." /> : <form className="card card-pad manager-book-form" onSubmit={(event) => void submit(event)}><div className="form-grid">
      <label>Full name<input required minLength={2} maxLength={150} disabled={saving} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label>
      <label>Email<input disabled value={profile?.email || ''} /></label>
      <label>Role<input disabled value={profile?.role || ''} /></label>
      <label>Phone<input maxLength={20} disabled={saving} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
      <label className="full">Address<input maxLength={255} disabled={saving} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label>
      <label>Current password<input type="password" autoComplete="current-password" disabled={saving} value={form.currentPassword} onChange={(event) => setForm({ ...form, currentPassword: event.target.value })} /></label>
      <label>New password<input type="password" minLength={8} maxLength={100} autoComplete="new-password" disabled={saving} value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} /></label>
    </div><button className="btn" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button></form>}
  </div></Navbar>
}
