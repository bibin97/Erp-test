import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, Edit3, X, Paperclip, Trash2, Send } from 'lucide-react';
import { fetchTasks, updateMyTaskProgress } from '../redux/slices/taskSlice';
import api from '../services/api';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { TableSkeleton } from '../components/Skeleton';
import { formatDate } from '../utils/formatters';
import toast from 'react-hot-toast';

export default function MyTasksPage() {
  const dispatch = useDispatch();
  const { list: tasks, loading } = useSelector((state) => state.tasks);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedTask, setSelectedTask] = useState(null);
  const [status, setStatus] = useState('Pending');
  const [progress, setProgress] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadTasks = useCallback(() => {
    dispatch(fetchTasks({ search, status: statusFilter, limit: 50 }));
  }, [dispatch, search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadTasks, 250);
    return () => clearTimeout(timer);
  }, [loadTasks]);

  const openUpdateModal = (t) => {
    setSelectedTask(t);
    setStatus(t.status);
    setProgress(t.progress ?? 0);
    setRemarks(t.remarks || '');
    setAttachments(t.attachments || []);
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 2MB limit`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments((prev) => [
          ...prev,
          { name: file.name, size: file.size, type: file.type, dataUrl: reader.result },
        ]);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await dispatch(
      updateMyTaskProgress({
        id: selectedTask._id,
        progressData: { status, progress, remarks, attachments },
      })
    );
    setSaving(false);
    if (updateMyTaskProgress.fulfilled.match(res)) {
      toast.success('Task progress updated');
      setSelectedTask(null);
      loadTasks();
    } else {
      toast.error(res.payload || 'Update failed');
    }
  };

  const handleSubmitForReview = async () => {
    setSaving(true);
    try {
      await api.patch(`/tasks/${selectedTask._id}/progress`, { status, progress, remarks, attachments });
      await api.post(`/tasks/${selectedTask._id}/submit`, { remarks });
      toast.success('Task submitted for Super Admin review');
      setSelectedTask(null);
      loadTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">My Assigned Tasks</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          View your assigned tasks and update progress, status, and remarks
        </p>
      </div>

      <div className="rounded-xl bg-white p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search my tasks..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-[#008080] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white focus:border-[#008080] focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      <div className="rounded-xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : tasks.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">No tasks assigned to you.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-semibold">Task</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Progress</th>
                  <th className="px-4 py-3 font-semibold">Due Date</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 max-w-xs">
                      <p className="font-semibold text-slate-900">{t.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{t.description}</p>
                      {t.reviewStatus && t.reviewStatus !== 'Not Submitted' && (
                        <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          Review: {t.reviewStatus}
                        </span>
                      )}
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
                          <div className="h-full bg-[#008080]" style={{ width: `${t.progress}%` }} />
                        </div>
                        <span className="text-[11px] font-medium text-slate-600">{t.progress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{formatDate(t.dueDate)}</td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => openUpdateModal(t)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#008080]/10 px-3 py-1.5 text-xs font-semibold text-[#008080] hover:bg-[#008080]/20"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-slate-900">Update Task Progress</h3>
              <button onClick={() => setSelectedTask(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs font-medium text-slate-700 mb-4">{selectedTask.title}</p>

            <form onSubmit={handleUpdate} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStatus(val);
                    if (val === 'Completed') setProgress(100);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white focus:border-[#008080] focus:outline-none"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Progress ({progress}%)</label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                  className="w-full accent-[#008080]"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Remarks</label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Add notes or progress details..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#008080] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Upload Files (Max 2MB per file)
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-slate-600 hover:border-[#008080] hover:text-[#008080]">
                  <Paperclip className="h-4 w-4" />
                  <span>Choose files to attach</span>
                  <input type="file" multiple onChange={handleFileChange} className="hidden" />
                </label>
                {attachments.length > 0 && (
                  <div className="mt-2 space-y-1.5 max-h-28 overflow-y-auto">
                    {attachments.map((att, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-md bg-slate-100 px-2.5 py-1.5"
                      >
                        <a
                          href={att.dataUrl}
                          download={att.name}
                          className="truncate text-[#008080] hover:underline font-medium"
                        >
                          {att.name}
                        </a>
                        <button
                          type="button"
                          onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-slate-400 hover:text-rose-600 ml-2"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTask(null)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#008080] px-3.5 py-2 font-semibold text-white hover:bg-[#006666] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Update'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSubmitForReview}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit for Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
