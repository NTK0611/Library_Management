import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import BookListPage from '../pages/reader/BookListPage';
import BookDetailPage from '../pages/reader/BookDetailPage';
import MyBorrowPage from '../pages/reader/MyBorrowPage';
import MyFinesPage from '../pages/reader/MyFinesPage';
import MyReservationsPage from '../pages/reader/MyReservationsPage';
import CopyManagePage from '../pages/librarian/CopyManagePage';
import CreateBorrowsPage from '../pages/librarian/CreateBorrowsPage';
import ReturnBookPage from '../pages/librarian/ReturnBookPage';
import FinePaymentPage from '../pages/librarian/FinePaymentPage';
import BookManagePage from '../pages/manager/BookManagePage';
import CategoryManagePage from '../pages/manager/CategoryManagePage';
import AuthorManagePage from '../pages/manager/AuthorManagePage';
import UserManagePage from '../pages/manager/UserManagePage';
import SettingPage from '../pages/manager/SettingPage';
import AuditLogPage from '../pages/manager/AuditLogPage';
import ReportPage from '../pages/manager/ReportPage';
import ImportBooksPage from '../pages/manager/ImportBooksPage';
import ProfilePage from '../pages/auth/ProfilePage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/books" replace />} />
          <Route path="/books" element={<BookListPage />} />
          <Route path="/books/:id" element={<BookDetailPage />} />
          <Route path="/profile" element={<ProfilePage />} />

          <Route element={<ProtectedRoute roles={['STUDENT', 'LECTURER']} />}>
            <Route path="/my-borrows" element={<MyBorrowPage />} />
            <Route path="/my/fines" element={<MyFinesPage />} />
            <Route path="/my-reservations" element={<MyReservationsPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['LIBRARIAN', 'MANAGER']} />}>
            <Route path="/librarian/copies" element={<CopyManagePage />} />
            <Route path="/librarian/borrows" element={<CreateBorrowsPage />} />
            <Route path="/librarian/returns" element={<ReturnBookPage />} />
            <Route path="/librarian/fines" element={<FinePaymentPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['MANAGER']} />}>
            <Route path="/manager/books" element={<BookManagePage />} />
            <Route path="/manager/categories" element={<CategoryManagePage />} />
            <Route path="/manager/authors" element={<AuthorManagePage />} />
            <Route path="/manager/users" element={<UserManagePage />} />
            <Route path="/manager/import" element={<ImportBooksPage />} />
            <Route path="/manager/reports" element={<ReportPage />} />
            <Route path="/manager/settings" element={<SettingPage />} />
            <Route path="/manager/audit" element={<AuditLogPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
