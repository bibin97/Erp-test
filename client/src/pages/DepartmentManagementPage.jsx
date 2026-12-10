import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Search, Edit2, Trash2, Eye, X, Building2 } from 'lucide-react';
import {
  fetchDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '../redux/slices/departmentSlice';
import { fetchUsers } from '../redux/slices/userSlice';
import { UserStatusBadge } from '../components/Badges';
import ConfirmModal from '../components/ConfirmModal';
import { TableSkeleton } from '../components/Skeleton';
import { formatDate } from '../utils/formatters';
import toast from 'react-hot-toast';

const EMPTY_FORM = {
  name: '',
  code: '',
  description: '',
  head: '',
  status: 'active',
};

export default function DepartmentManagementPage() {
  const dispatch = useDispatch();
  const { list: departments, loading } = useSelector((state) => state.departments);
  const { list: users } = useSelector((state) => state.users);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [viewDept, setViewDept] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDepartments = useCallback(() => {
    dispatch(fetchDepartments({ search, status: statusFilter }));
  }, [dispatch, search, statusFilter]);

  useEffect(() => {
    dispatch(fetchUsers({ status: 'active', limit: 100 }));
  }, [dispatch]);

  useEffect(() => {
    const timer = setTimeout(loadDepartments, 250);
    return () => clearTimeout(timer);
  }, [loadDepartments]);

  const openCreate = () => {
    setEditingDept(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (d) => {
    setEditingDept(d);
    setForm({
      name: d.name || '',
      code: d.code || '',
      description: d.description || '',
      head: d.head?._id || '',
      status: d.status || 'active',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = { ...form, head: form.head || null };
    if (editingDept) {
      const res = await dispatch(updateDepartment({ id: editingDept._id, deptData: payload }));
      if (updateDepartment.fulfilled.match(res)) {
        toast.success('Department updated');
        setModalOpen(false);
        loadDepartments();
      } else {
        toast.error(res.payload || 'Update failed');
      }
    } else {
      const res = await dispatch(createDepartment(payload));
      if (createDepartment.fulfilled.match(res)) {
        toast.success('Department created');
        setModalOpen(false);
        loadDepartments();
      } else {
        toast.error(res.payload || 'Creation failed');
      }
    }
    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await dispatch(deleteDepartment(deleteTarget._id));
    setDeleting(false);
    if (deleteDepartment.fulfilled.match(res)) {
      toast.success('Department deleted');
      setDeleteTarget(null);
      loadDepartments();
    } else {
      toast.error(res.payload || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Department Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Organize departments, heads, and track department-level task metrics
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-[#008080] px-4 py-2 text-xs font-semibold text-white hover:bg-[#006666]"
        >
          <Plus className="h-4 w-4" />
          Create Department
        </button>
      </div>

      <div className="rounded-xl bg-white p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by department name or code..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-[#008080] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white focus:border-[#008080] focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="rounded-xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : departments.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No departments found. Click &quot;Create Department&quot; to add one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Head</th>
                  <th className="px-4 py-3 font-semibold">Employees</th>
                  <th className="px-4 py-3 font-semibold">Tasks (Done / Total)</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departments.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-[#008080]" />
                        {d.name}
                      </p>
                      <p className="text-[11px] text-slate-500">{d.code}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{d.head?.fullName || '—'}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-800">{d.employeeCount ?? 0}</td>
                    <td className="px-4 py-3.5 text-slate-700">
                      <span className="font-semibold text-[#008080]">{d.completedTasks ?? 0}</span> /{' '}
                      {d.totalTasks ?? 0}
                    </td>
                    <td className="px-4 py-3.5">
                      <UserStatusBadge status={d.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setViewDept(d)}
                          title="View Details"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#008080]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEdit(d)}
                          title="Edit Department"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#008080]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(d)}
                          title="Delete Department"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">
                {editingDept ? 'Edit Department' : 'Create Department'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Department Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Code *</label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="DEPT-SLS"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Department Head</label>
                  <select
                    value={form.head}
                    onChange={(e) => setForm({ ...form, head: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white focus:border-[#008080] focus:outline-none"
                  >
                    <option value="">None</option>
                    {users.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white focus:border-[#008080] focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#008080] px-4 py-2 font-semibold text-white hover:bg-[#006666] disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingDept ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">Department Details</h3>
              <button onClick={() => setViewDept(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Name</span>
                <span className="font-semibold text-slate-900">{viewDept.name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Code</span>
                <span className="font-medium text-slate-800">{viewDept.code}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Head</span>
                <span className="font-medium text-slate-800">{viewDept.head?.fullName || '—'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Employees</span>
                <span className="font-medium text-slate-800">{viewDept.employeeCount ?? 0}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Tasks (Completed / Total)</span>
                <span className="font-medium text-slate-800">
                  {viewDept.completedTasks ?? 0} / {viewDept.totalTasks ?? 0}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Created</span>
                <span className="font-medium text-slate-800">{formatDate(viewDept.createdAt)}</span>
              </div>
              <div className="pt-1">
                <span className="text-slate-500">Description</span>
                <p className="mt-1 text-slate-700">{viewDept.description || '—'}</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setViewDept(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Department"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Departments with assigned employees cannot be deleted.`}
        confirmText="Delete Department"
      />
    </div>
  );
}
