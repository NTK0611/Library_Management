import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import type { Role } from '../types';

const menu: { to: string; label: string; roles: Role[] }[] = [
  { to: '/books', label: 'Books', roles: ['STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER'] },
  { to: '/profile', label: 'My Profile', roles: ['STUDENT', 'LECTURER', 'LIBRARIAN', 'MANAGER'] },
  { to: '/my-borrows', label: 'My Borrows', roles: ['STUDENT', 'LECTURER'] },
  { to: '/my-reservations', label: 'My Reservations', roles: ['STUDENT', 'LECTURER'] },
  { to: '/my/fines', label: 'My Fines', roles: ['STUDENT', 'LECTURER'] },
  { to: '/librarian/copies', label: 'Physical Copies', roles: ['LIBRARIAN', 'MANAGER'] },
  { to: '/librarian/borrows', label: 'Create Borrow Slip', roles: ['LIBRARIAN', 'MANAGER'] },
  { to: '/librarian/returns', label: 'Returns', roles: ['LIBRARIAN', 'MANAGER'] },
  { to: '/librarian/fines', label: 'Fine Payments', roles: ['LIBRARIAN', 'MANAGER'] },
  { to: '/manager/books', label: 'Books Management', roles: ['MANAGER'] },
  { to: '/manager/categories', label: 'Categories', roles: ['MANAGER'] },
  { to: '/manager/authors', label: 'Authors', roles: ['MANAGER'] },
  { to: '/manager/users', label: 'Users', roles: ['MANAGER'] },
  { to: '/manager/import', label: 'Import Books', roles: ['MANAGER'] },
  { to: '/manager/reports', label: 'Reports', roles: ['MANAGER'] },
  { to: '/manager/settings', label: 'Settings', roles: ['MANAGER'] },
  { to: '/manager/audit', label: 'Audit Log', roles: ['MANAGER'] },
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
