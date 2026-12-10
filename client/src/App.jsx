import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import { fetchCurrentUser } from './redux/slices/authSlice';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/LoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import UserManagementPage from './pages/UserManagementPage';
import TaskManagementPage from './pages/TaskManagementPage';
import AuditLogsPage from './pages/AuditLogsPage';
import DepartmentManagementPage from './pages/DepartmentManagementPage';
import UserDashboardPage from './pages/UserDashboardPage';
import MyTasksPage from './pages/MyTasksPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  const dispatch = useDispatch();
  const { token, isAuthenticated, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch, token]);

  const homePath = isAuthenticated
    ? user?.role === 'super_admin'
      ? '/admin/dashboard'
      : '/dashboard'
    : '/login';

  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      <Routes>
        <Route path="/login" element={<LoginPage mode="admin" />} />
        <Route path="/user-login" element={<LoginPage mode="user" />} />

        {/* Super Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/users" element={<UserManagementPage />} />
            <Route path="/admin/departments" element={<DepartmentManagementPage />} />
            <Route path="/admin/tasks" element={<TaskManagementPage />} />
            <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
          </Route>
        </Route>

        {/* Regular User Routes */}
        <Route element={<ProtectedRoute allowedRoles={['user']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<UserDashboardPage />} />
            <Route path="/my-tasks" element={<MyTasksPage />} />
          </Route>
        </Route>

        {/* Shared Authenticated Routes */}
        <Route element={<ProtectedRoute allowedRoles={['super_admin', 'user']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to={homePath} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
