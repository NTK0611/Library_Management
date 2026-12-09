import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from '../components/ProtectedRoute'
import LoginPage from '../pages/auth/LoginPage'
import RegisterPage from '../pages/auth/RegisterPage'
import BookListPage from '../pages/reader/BookListPage'
import BookDetailPage from '../pages/reader/BookDetailPage'
import MyBorrowPage from '../pages/reader/MyBorrowPage'
import MyFinesPage from '../pages/reader/MyFinesPage'
import MyReservationsPage from '../pages/reader/MyReservationsPage'
import BookManagePage from '../pages/manager/BookManagePage'
import CategoryManagePage from '../pages/manager/CategoryManagePage'
import AuthorManagePage from '../pages/manager/AuthorManagePage'
import CopyManagePage from '../pages/librarian/CopyManagePage'
import CreateBorrowsPage from '../pages/librarian/CreateBorrowsPage'
import ReturnBookPage from '../pages/librarian/ReturnBookPage'
import FinePaymentPage from '../pages/librarian/FinePaymentPage'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<BookListPage />} />
        <Route path="/books/:id" element={<BookDetailPage />} />
        <Route path="/my/borrows" element={<MyBorrowPage />} />
        <Route path="/my/fines" element={<MyFinesPage />} />
        <Route path="/my/reservations" element={<MyReservationsPage />} />
        <Route element={<ProtectedRoute roles={['LIBRARIAN', 'MANAGER']} />}>
          <Route path="/librarian/copies" element={<CopyManagePage />} />
          <Route path="/librarian/borrows/create" element={<CreateBorrowsPage />} />
          <Route path="/librarian/returns" element={<ReturnBookPage />} />
          <Route path="/librarian/fines" element={<FinePaymentPage />} />
        </Route>
        <Route element={<ProtectedRoute roles={['MANAGER']} />}>
          <Route path="/manager/books" element={<BookManagePage />} />
          <Route path="/manager/categories" element={<CategoryManagePage />} />
          <Route path="/manager/authors" element={<AuthorManagePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
