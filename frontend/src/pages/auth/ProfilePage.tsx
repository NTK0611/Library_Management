import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import { userApi, type UserProfile } from '../../api/userApi'
import { useAuth } from '../../context/useAuth'

export default function ProfilePage() {
  const { updateUser } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [form, setForm] = useState({ fullName: '', phone: '', address: '', currentPassword: '', newPassword: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    void userApi.getProfile().then((user) => {
      setProfile(user)
      setForm((current) => ({ ...current, fullName: user.fullName, phone: user.phone || '', address: user.address || '' }))
    }).catch(() => setError('Unable to load your profile.'))
  }, [])
  const submit = async (event: FormEvent) => {
    event.preventDefault()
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
    } catch { setError('Unable to update profile. If changing your password, enter the current password and use at least 8 characters.') }
  }
  return <Navbar><div className="page"><div className="page-head"><div><h1>My Profile</h1><p>Update your contact details and password.</p></div></div>
    {notice && <p className="notice">{notice}</p>}{error && <p className="error">{error}</p>}
    <form className="card card-pad manager-book-form" onSubmit={submit}><div className="form-grid">
      <label>Full name<input required minLength={2} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label>
      <label>Email<input disabled value={profile?.email || ''} /></label>
      <label>Role<input disabled value={profile?.role || ''} /></label>
      <label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
      <label className="full">Address<input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label>
      <label>Current password<input type="password" autoComplete="current-password" value={form.currentPassword} onChange={(event) => setForm({ ...form, currentPassword: event.target.value })} /></label>
      <label>New password<input type="password" minLength={8} autoComplete="new-password" value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} /></label>
    </div><button className="btn" type="submit">Save profile</button></form>
  </div></Navbar>
}
