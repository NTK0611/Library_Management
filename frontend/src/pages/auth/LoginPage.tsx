import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    try { await login({ email, password }); navigate('/') }
    catch (err: unknown) { setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Login failed') }
  }

  return (
    <div className="auth-page"><section className="card auth-card">
      <div className="brand"><span className="brand-mark">L</span><span>Library</span></div>
      <h1>Sign in</h1><p className="muted">Access the catalog and borrowing account.</p>
      {error && <p className="error">{error}</p>}
      <form onSubmit={submit}>
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" required placeholder="Mật khẩu" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn" type="submit">Sign in</button>
      </form>
      <p className="auth-link">No account? <Link to="/register"><strong>Create account</strong></Link></p>
    </section></div>
  )
}
