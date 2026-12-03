import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';

const Temp = ({ title }: { title: string }) => <h1>{title}</h1>;

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Temp title="LOGIN" />} />
      <Route path="/register" element={<Temp title="REGISTER" />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/books" replace />} />
          <Route path="/books" element={<Temp title="BOOKS" />} />

          <Route element={<ProtectedRoute roles={['STUDENT', 'LECTURER']} />}>
            <Route path="/my-borrows" element={<Temp title="My Borrows" />} />
          </Route>
          <Route element={<ProtectedRoute roles={['LIBRARIAN', 'MANAGER']} />}>
            <Route path="/librarian/borrows" element={<Temp title="Create Borrow Slip" />} />
          </Route>
          <Route element={<ProtectedRoute roles={['MANAGER']} />}>
            <Route path="/manager/users" element={<Temp title="USERS" />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}