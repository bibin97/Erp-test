import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Eye,
  Paperclip,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import api from '../services/api';
import { fetchTasks, createTask, updateTask, deleteTask } from '../redux/slices/taskSlice';
import { fetchUsers } from '../redux/slices/userSlice';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import ConfirmModal from '../components/ConfirmModal';
import { TableSkeleton } from '../components/Skeleton';
import { exportToCSV, exportToExcel, formatDate, toInputDate } from '../utils/formatters';
import toast from 'react-hot-toast';

const EMPTY_TASK = {
  title: '',
  description: '',
  assignedTo: '',
  priority: 'Medium',
  status: 'Pending',
  startDate: '',
  dueDate: '',
  progress: 0,
  remarks: '',
};

export default function TaskManagementPage() {
  const dispatch = useDispatch();
  const { list: tasks, pagination, loading } = useSelector((state) => state.tasks);
  const { list: users } = useSelector((state) => state.users);

  const [viewMode, setViewMode] = useState('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(EMPTY_TASK);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [viewTask, setViewTask] = useState(null);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const handleReview = async (action) => {
    if (!viewTask) return;
    setReviewing(true);
    try {
      await api.patch(`/tasks/${viewTask._id}/review`, {
        action,
        feedback: reviewFeedback,
      });
      toast.success(`Task ${action === 'approve' ? 'accepted' : 'rejected'} successfully`);
      setViewTask(null);
      setReviewFeedback('');
      loadTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review failed');
    } finally {
      setReviewing(false);
    }
  };

  const loadTasks = useCallback(() => {
    dispatch(
      fetchTasks({
        search,
        status: statusFilter,
        priority: priorityFilter,
        assignedTo: assigneeFilter,
        page,
        limit: viewMode === 'kanban' ? 50 : 10,
      })
    );
  }, [dispatch, search, statusFilter, priorityFilter, assigneeFilter, page, viewMode]);

  useEffect(() => {
    dispatch(fetchUsers({ status: 'active', limit: 100 }));
  }, [dispatch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTasks();
    }, 250);
    const handleExportExcel = () => {
    exportToExcel(
      'erp_tasks.xls',
      'Tasks',
      ['Title', 'Assigned To', 'Priority', 'Status', 'Progress', 'Start Date', 'Due Date'],
      tasks.map((t) => [
        t.title,
        t.assignedTo?.fullName || '',
        t.priority,
        t.status,
        `${t.progress}%`,
        formatDate(t.startDate),
        formatDate(t.dueDate),
      ])
    );
  };

  return () => clearTimeout(timer);
  }, [loadTasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    const today = new Date().toISOString().split('T')[0];
    setForm({ ...EMPTY_TASK, startDate: today });
    setModalOpen(true);
  };

  const openEditModal = (t) => {
    setEditingTask(t);
    setForm({
      title: t.title || '',
      description: t.description || '',
      assignedTo: t.assignedTo?._id || '',
      priority: t.priority || 'Medium',
      status: t.status || 'Pending',
      startDate: toInputDate(t.startDate),
      dueDate: toInputDate(t.dueDate),
      progress: t.progress ?? 0,
      remarks: t.remarks || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (new Date(form.dueDate) < new Date(form.startDate)) {
      toast.error('Due date cannot be earlier than start date');
      return;
    }
    setSubmitting(true);
    if (editingTask) {
      const res = await dispatch(updateTask({ id: editingTask._id, taskData: form }));
      if (updateTask.fulfilled.match(res)) {
        toast.success('Task updated successfully');
        setModalOpen(false);
        loadTasks();
      } else {
        toast.error(res.payload || 'Update failed');
      }
    } else {
      const res = await dispatch(createTask(form));
      if (createTask.fulfilled.match(res)) {
        toast.success('Task created & assigned');
        setModalOpen(false);
        loadTasks();
      } else {
        toast.error(res.payload || 'Creation failed');
      }
    }
    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await dispatch(deleteTask(deleteTarget._id));
    setDeleting(false);
    if (deleteTask.fulfilled.match(res)) {
      toast.success('Task deleted');
      setDeleteTarget(null);
      loadTasks();
    } else {
      toast.error(res.payload || 'Delete failed');
    }
  };

  const handleExportCSV = () => {
    exportToCSV(
      'erp_tasks.csv',
      ['Title', 'Assigned To', 'Priority', 'Status', 'Progress', 'Start Date', 'Due Date'],
      tasks.map((t) => [
        t.title,
        t.assignedTo?.fullName || '',
        t.priority,
        t.status,
        `${t.progress}%`,
        formatDate(t.startDate),
        formatDate(t.dueDate),
      ])
    );
  };

  const handleExportExcel = () => {
    exportToExcel(
      'erp_tasks.xls',
      'Tasks',
      ['Title', 'Assigned To', 'Priority', 'Status', 'Progress', 'Start Date', 'Due Date'],
      tasks.map((t) => [
        t.title,
        t.assignedTo?.fullName || '',
        t.priority,
        t.status,
        `${t.progress}%`,
        formatDate(t.startDate),
        formatDate(t.dueDate),
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Task Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Assign, track, and monitor task progress across teams
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
            <button
              onClick={() => setViewMode('table')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium flex items-center gap-1 ${
                viewMode === 'table' ? 'bg-[#008080] text-white' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium flex items-center gap-1 ${
                viewMode === 'kanban' ? 'bg-[#008080] text-white' : 'text-slate-600'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Kanban
            </button>
          </div>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
          >
            <Download className="h-4 w-4" />
            Export Excel
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#008080] px-4 py-2 text-xs font-semibold text-white hover:bg-[#006666]"
          >
            <Plus className="h-4 w-4" />
            Create Task
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-white p-4 border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search tasks..."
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
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white focus:border-[#008080] focus:outline-none"
        >
          <option value="">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Urgent">Urgent</option>
        </select>
        <select
          value={assigneeFilter}
          onChange={(e) => {
            setAssigneeFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white focus:border-[#008080] focus:outline-none"
        >
          <option value="">All Assignees</option>
          {users.map((u) => (
            <option key={u._id} value={u._id}>
              {u.fullName} ({u.employeeId})
            </option>
          ))}
        </select>
      </div>

      {/* Content */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {['Pending', 'In Progress', 'Completed'].map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            const handleExportExcel = () => {
    exportToExcel(
      'erp_tasks.xls',
      'Tasks',
      ['Title', 'Assigned To', 'Priority', 'Status', 'Progress', 'Start Date', 'Due Date'],
      tasks.map((t) => [
        t.title,
        t.assignedTo?.fullName || '',
        t.priority,
        t.status,
        `${t.progress}%`,
        formatDate(t.startDate),
        formatDate(t.dueDate),
      ])
    );
  };

  return (
              <div
                key={col}
                onDragOver={(e) => e.preventDefault()}
                onDrop={async (e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData('text/plain');
                  if (!taskId) return;
                  const res = await dispatch(updateTask({ id: taskId, taskData: { status: col } }));
                  if (updateTask.fulfilled.match(res)) {
                    toast.success(`Moved task to ${col}`);
                  }
                }}
                className="rounded-xl bg-slate-100/80 p-4 border border-slate-200 min-h-[280px]"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{col}</h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {colTasks.map((t) => (
                    <div
                      key={t._id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', t._id)}
                      className="cursor-grab active:cursor-grabbing rounded-lg bg-white p-3.5 border border-slate-200 shadow-xs hover:border-[#008080]/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">{t.title}</p>
                        <PriorityBadge priority={t.priority} />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{t.description}</p>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                        <span>{t.assignedTo?.fullName}</span>
                        <span>{t.progress}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <TableSkeleton rows={6} cols={6} />
          ) : tasks.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">No tasks found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Task</th>
                    <th className="px-4 py-3 font-semibold">Assignee</th>
                    <th className="px-4 py-3 font-semibold">Priority</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Progress</th>
                    <th className="px-4 py-3 font-semibold">Due Date</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.map((t) => (
                    <tr key={t._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 max-w-xs">
                        <p className="font-semibold text-slate-900 truncate">{t.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">{t.description}</p>
                        {t.reviewStatus && t.reviewStatus !== 'Not Submitted' && (
                          <span className="mt-1 inline-block rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#008080]">
                            Review: {t.reviewStatus}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-800">{t.assignedTo?.fullName || '—'}</p>
                        <p className="text-[11px] text-slate-500">{t.assignedTo?.employeeId}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={t.status} isOverdue={t.isOverdue} />
                      </td>
                      <td className="px-4 py-3.5 w-32">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 flex-1 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full bg-[#008080]"
                              style={{ width: `${t.progress}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-slate-600">{t.progress}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{formatDate(t.dueDate)}</td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setViewTask(t)}
                            title="View Full Task Details"
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#008080]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(t)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#008080]"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(t)}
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

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} tasks)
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
      )}

      {/* Create/Edit Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">
                {editingTask ? 'Edit Task' : 'Create & Assign Task'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Assign To (Active Users) *</label>
                  <select
                    required
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white focus:border-[#008080] focus:outline-none"
                  >
                    <option value="">Select user...</option>
                    {users
                      .filter((u) => u.role === 'user')
                      .map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.fullName} ({u.employeeId})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white focus:border-[#008080] focus:outline-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                  />
                </div>
              </div>
              {editingTask && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Status</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white focus:border-[#008080] focus:outline-none"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Progress ({form.progress}%)</label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={form.progress}
                      onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
                      className="w-full accent-[#008080] mt-2"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="block font-medium text-slate-700 mb-1">Remarks</label>
                <input
                  type="text"
                  value={form.remarks}
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                />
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
                  {submitting ? 'Saving...' : editingTask ? 'Update Task' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Full Task Details Modal */}
      {viewTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">Task Details & Updates</h3>
              <button onClick={() => setViewTask(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-slate-500">Title</p>
                <p className="font-semibold text-slate-900 text-sm">{viewTask.title}</p>
              </div>
              <div>
                <p className="text-slate-500">Description</p>
                <p className="text-slate-700 mt-0.5 whitespace-pre-wrap">{viewTask.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <p className="text-slate-500">Assigned To</p>
                  <p className="font-medium text-slate-800">
                    {viewTask.assignedTo?.fullName} ({viewTask.assignedTo?.employeeId})
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Priority & Status</p>
                  <div className="mt-1 flex items-center gap-2">
                    <PriorityBadge priority={viewTask.priority} />
                    <StatusBadge status={viewTask.status} isOverdue={viewTask.isOverdue} />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-slate-500">Progress</p>
                  <p className="font-semibold text-[#008080]">{viewTask.progress}%</p>
                </div>
                <div>
                  <p className="text-slate-500">Due Date</p>
                  <p className="font-medium text-slate-800">{formatDate(viewTask.dueDate)}</p>
                </div>
              </div>
              <div>
                <p className="text-slate-500">Employee Remarks / Notes</p>
                <div className="mt-1 rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-slate-700">
                  {viewTask.remarks || 'No remarks added yet.'}
                </div>
              </div>
              <div>
                <p className="text-slate-500 flex items-center gap-1">
                  <Paperclip className="h-3.5 w-3.5" />
                  Uploaded Files ({viewTask.attachments?.length || 0})
                </p>
                {viewTask.attachments?.length > 0 ? (
                  <div className="mt-1.5 space-y-1.5">
                    {viewTask.attachments.map((att, idx) => (
                      <a
                        key={idx}
                        href={att.dataUrl}
                        download={att.name}
                        className="flex items-center justify-between rounded-md bg-teal-50/60 border border-teal-200 px-3 py-2 text-[#008080] hover:bg-teal-50 font-medium"
                      >
                        <span className="truncate">{att.name}</span>
                        <span className="text-[10px] uppercase ml-2 shrink-0">Download</span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 mt-1">No files uploaded.</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200">
                <p className="font-semibold text-slate-900 mb-2">
                  Super Admin Review ({viewTask.reviewStatus || 'Not Submitted'})
                </p>
                <input
                  type="text"
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  placeholder="Write review feedback for employee (optional)..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#008080] focus:outline-none mb-3"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleReview('approve')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Accept (Approve)
                  </button>
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleReview('reject')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setViewTask(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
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
        title="Delete Task"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmText="Delete Task"
      />
    </div>
  );
}
