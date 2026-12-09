import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  menuOpen?: boolean;
  onToggleMenu?: () => void;
  children?: ReactNode;
}

export default function Navbar({ menuOpen = false, onToggleMenu, children }: NavbarProps) {
  const { user, logout } = useAuth();
  if (children) return <>{children}</>;

  return (
    <header className="navbar">
      <button
        className="menu-btn"
        onClick={onToggleMenu}
        aria-label="Toggle navigation"
        aria-expanded={menuOpen}
      >
        ☰
      </button>
      <strong className="brand">LIBRARY</strong>
      <span className="user-name">{user?.fullName}</span>
      <button className="logout-btn" onClick={logout}>Logout</button>
    </header>
  );
}
