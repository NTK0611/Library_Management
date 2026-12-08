import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

const Temp = ({ title }: { title: string }) => <h1>{title}</h1>;

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/books" replace />} />
          <Route path="/books" element={<Temp title="Books" />} />

          <Route element={<ProtectedRoute roles={['STUDENT', 'LECTURER']} />}>
            <Route path="/my-borrows" element={<Temp title="My Borrows" />} />
          </Route>
          <Route element={<ProtectedRoute roles={['LIBRARIAN', 'MANAGER']} />}>
            <Route path="/librarian/borrows" element={<Temp title="Create Borrow Slip" />} />
          </Route>
          <Route element={<ProtectedRoute roles={['MANAGER']} />}>
            <Route path="/manager/users" element={<Temp title="Users" />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}