import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../../api/authApi'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    try { await authApi.register({ fullName, email, password }); navigate('/login') }
    catch (err: unknown) { setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Registration failed') }
  }

  return (
    <div className="auth-page"><section className="card auth-card">
      <div className="brand"><span className="brand-mark">L</span><span>Library</span></div>
      <h1>Create account</h1><p className="muted">Register to borrow and reserve books.</p>
      {error && <p className="error">{error}</p>}
      <form onSubmit={submit}>
        <input required placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" required minLength={6} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn" type="submit">Create account</button>
      </form>
      <p className="auth-link">Already have an account? <Link to="/login"><strong>Sign in</strong></Link></p>
    </section></div>
  )
}
