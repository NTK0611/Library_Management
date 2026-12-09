import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const signOut = () => { logout(); navigate('/login') }
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/"><span className="brand-mark">L</span><span>Library</span></Link>
        <nav className="nav-links">
          <Link to="/">Catalog</Link><Link to="/my/borrows">My borrows</Link><Link to="/my/reservations">Reservations</Link><Link to="/my/fines">Fines</Link>
          {user?.role === 'LIBRARIAN' || user?.role === 'MANAGER' ? <Link to="/librarian/borrows/create">Librarian Desk</Link> : null}
          {user?.role === 'MANAGER' ? <Link to="/manager/books">Management</Link> : null}
        </nav>
        <div className="user-menu"><span className="avatar">{user?.fullName.charAt(0).toUpperCase()}</span><button className="btn secondary small" type="button" onClick={signOut}>Sign out</button></div>
      </header>
      <main>{children}</main>
    </div>
  )
}
