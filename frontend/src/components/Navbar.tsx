import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
}

export default function Navbar({ menuOpen, onToggleMenu }: NavbarProps) {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <button className="menu-btn" onClick={onToggleMenu}
        aria-label="menuOpen" aria-expanded={menuOpen}>☰</button>
      <strong className="brand">LIBRARY</strong>
      <span className="user-name">{user?.fullName}</span>
      <button className="logout-btn" onClick={logout}>Logout</button>
    </header>
  );
}
