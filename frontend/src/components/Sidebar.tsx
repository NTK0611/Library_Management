import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';

const menu: { to: string; label: string; roles: Role[] }[] = [
  { to: '/books', label: 'BOOKS', roles: ['STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER'] },
  { to: '/my-borrows', label: 'My Borrows', roles: ['STUDENT', 'LECTURER'] },
  { to: '/librarian/borrows', label: 'Create Borrow Slip', roles: ['LIBRARIAN', 'MANAGER'] },
  { to: '/manager/users', label: 'USERS', roles: ['MANAGER'] },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <>
      {open && <div className="backdrop" onClick={onClose} />}
      <nav className={open ? 'sidebar open' : 'sidebar'}>
        {menu.filter((m) => m.roles.includes(user.role)).map((m) => (
          <NavLink key={m.to} to={m.to} onClick={onClose}>{m.label}</NavLink>
        ))}
      </nav>
    </>
  );
}
