import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  KeyRound,
  Power,
  X,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  fetchUsers,
  createUser,
  updateUser,
  toggleUserStatus,
  resetUserPassword,
  deleteUser,
} from '../redux/slices/userSlice';
import { UserStatusBadge } from '../components/Badges';
import ConfirmModal from '../components/ConfirmModal';
import { TableSkeleton } from '../components/Skeleton';
import { exportToCSV, exportToExcel, formatDate } from '../utils/formatters';
import toast from 'react-hot-toast';

const EMPTY_FORM = {
  fullName: '',
  employeeId: '',
  email: '',
  password: '',
  phone: '',
  department: '',
  designation: '',
  role: 'user',
  status: 'active',
};

export default function UserManagementPage() {
  const dispatch = useDispatch();
  const { list: users, departments, pagination, loading } = useSelector((state) => state.users);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [viewTarget, setViewTarget] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(() => {
    dispatch(
      fetchUsers({
        search,
        status: statusFilter,
        department: deptFilter,
        page,
        limit: 10,
      })
    );
  }, [dispatch, search, statusFilter, deptFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 250);
    const handleExportExcel = () => {
    exportToExcel(
      'erp_users.xls',
      'Users',
      ['Employee ID', 'Full Name', 'Email', 'Phone', 'Department', 'Designation', 'Role', 'Status', 'Created'],
      users.map((u) => [
        u.employeeId,
        u.fullName,
        u.email,
        u.phone,
        u.department,
        u.designation,
        u.role,
        u.status,
        formatDate(u.createdAt),
      ])
    );
  };

  return () => clearTimeout(timer);
  }, [loadUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setForm({
      fullName: u.fullName || '',
      employeeId: u.employeeId || '',
      email: u.email || '',
      password: '',
      phone: u.phone || '',
      department: u.department || '',
      designation: u.designation || '',
      role: u.role || 'user',
      status: u.status || 'active',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    if (editingUser) {
      const payload = { ...form };
      delete payload.password;
      const res = await dispatch(updateUser({ id: editingUser._id, userData: payload }));
      if (updateUser.fulfilled.match(res)) {
        toast.success('User updated successfully');
        setModalOpen(false);
        loadUsers();
      } else {
        toast.error(res.payload || 'Update failed');
      }
    } else {
      if (form.password.length < 8) {
        toast.error('Password must be at least 8 characters');
        setSubmitting(false);
        return;
      }
      const res = await dispatch(createUser(form));
      if (createUser.fulfilled.match(res)) {
        toast.success('User created successfully');
        setModalOpen(false);
        loadUsers();
      } else {
        toast.error(res.payload || 'Creation failed');
      }
    }
    setSubmitting(false);
  };

  const handleToggleStatus = async (u) => {
    const res = await dispatch(toggleUserStatus(u._id));
    if (toggleUserStatus.fulfilled.match(res)) {
      toast.success(`User ${res.payload.status === 'active' ? 'activated' : 'deactivated'}`);
    } else {
      toast.error(res.payload || 'Failed to update status');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    const res = await dispatch(resetUserPassword({ id: resetTarget._id, newPassword }));
    if (resetUserPassword.fulfilled.match(res)) {
      toast.success('Password reset successfully');
      setResetTarget(null);
      setNewPassword('');
    } else {
      toast.error(res.payload || 'Failed to reset password');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await dispatch(deleteUser(deleteTarget._id));
    setDeleting(false);
    if (deleteUser.fulfilled.match(res)) {
      toast.success(res.payload.message || 'User deleted');
      setDeleteTarget(null);
      loadUsers();
    } else {
      toast.error(res.payload || 'Failed to delete user');
    }
  };

  const handleExportCSV = () => {
    exportToCSV(
      'erp_users.csv',
      ['Employee ID', 'Full Name', 'Email', 'Phone', 'Department', 'Designation', 'Role', 'Status', 'Created'],
      users.map((u) => [
        u.employeeId,
        u.fullName,
        u.email,
        u.phone,
        u.department,
        u.designation,
        u.role,
        u.status,
        formatDate(u.createdAt),
      ])
    );
  };

  const handleExportExcel = () => {
    exportToExcel(
      'erp_users.xls',
      'Users',
      ['Employee ID', 'Full Name', 'Email', 'Phone', 'Department', 'Designation', 'Role', 'Status', 'Created'],
      users.map((u) => [
        u.employeeId,
        u.fullName,
        u.email,
        u.phone,
        u.department,
        u.designation,
        u.role,
        u.status,
        formatDate(u.createdAt),
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">User Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, manage, and control employee access across the organization
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
          >
            <Download className="h-4 w-4" />
            Export Excel
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-[#008080] px-4 py-2 text-xs font-semibold text-white hover:bg-[#006666]"
          >
            <Plus className="h-4 w-4" />
            Add User
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-white p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, employee ID..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-[#008080] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white focus:border-[#008080] focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white focus:border-[#008080] focus:outline-none"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">No users found matching your criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-semibold">Employee</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-[11px] text-slate-500">
                        {u.employeeId} • {u.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-800">{u.department}</p>
                      <p className="text-[11px] text-slate-500">{u.designation}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {u.role === 'super_admin' ? 'Super Admin' : 'User'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <UserStatusBadge status={u.status} />
                    </td>
                    <td className="px-4 py-3.5 text-slate-500">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setViewTarget(u)}
                          title="View User Details"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#008080]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(u)}
                          title="Edit User"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#008080]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setResetTarget(u);
                            setNewPassword('');
                          }}
                          title="Reset Password"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        {!u.isInitialSuperAdmin && (
                          <>
                            <button
                              onClick={() => handleToggleStatus(u)}
                              title={u.status === 'active' ? 'Deactivate' : 'Activate'}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-sky-600"
                            >
                              <Power className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(u)}
                              title="Delete User"
                              className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} users)
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-md border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-md border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">
                {editingUser ? 'Edit User' : 'Create New User'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Employee ID *</label>
                  <input
                    type="text"
                    required
                    value={form.employeeId}
                    onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                    placeholder="EMP-1001"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                  />
                </div>
              </div>
              {!editingUser && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Password * (min 8 chars)</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-9 focus:border-[#008080] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Department *</label>
                  <input
                    type="text"
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Designation *</label>
                  <input
                    type="text"
                    required
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Role</label>
                  <select
                    value={form.role}
                    disabled={editingUser?.isInitialSuperAdmin}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white focus:border-[#008080] focus:outline-none"
                  >
                    <option value="user">User</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    disabled={editingUser?.isInitialSuperAdmin}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white focus:border-[#008080] focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#008080] px-4 py-2 font-semibold text-white hover:bg-[#006666] disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">Reset Password</h3>
            <p className="text-xs text-slate-500 mt-1">
              Set a new password for {resetTarget.fullName}
            </p>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4 text-xs">
              <input
                type="password"
                required
                minLength={8}
                placeholder="New password (min 8 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#008080] px-3.5 py-2 font-semibold text-white hover:bg-[#006666]"
                >
                  Reset Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View User Details Modal */}
      {viewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">User Details</h3>
              <button onClick={() => setViewTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Full Name</span>
                <span className="font-semibold text-slate-900">{viewTarget.fullName}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Employee ID</span>
                <span className="font-medium text-slate-800">{viewTarget.employeeId}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Email</span>
                <span className="font-medium text-slate-800">{viewTarget.email}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Phone</span>
                <span className="font-medium text-slate-800">{viewTarget.phone || '—'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Department</span>
                <span className="font-medium text-slate-800">{viewTarget.department}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Designation</span>
                <span className="font-medium text-slate-800">{viewTarget.designation}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Role</span>
                <span className="font-medium text-slate-800">{viewTarget.role === 'super_admin' ? 'Super Admin' : 'User'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Status</span>
                <UserStatusBadge status={viewTarget.status} />
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Joined</span>
                <span className="font-medium text-slate-800">{formatDate(viewTarget.createdAt)}</span>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setViewTarget(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete User"
        message={`Are you sure you want to delete ${deleteTarget?.fullName}? Any tasks assigned to this user will be safely reassigned to you.`}
        confirmText="Delete User"
      />
    </div>
  );
}
