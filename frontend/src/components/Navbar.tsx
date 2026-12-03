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
        aria-label="Mở menu" aria-expanded={menuOpen}>☰</button>
      <strong className="brand">LIBRARY</strong>
      <span className="user-name">{user?.fullName}</span>
      <button className="logout-btn" onClick={logout}>LOGOUT</button>
    </header>
  );
}
