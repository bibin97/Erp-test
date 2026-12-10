import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { ClipboardList, Clock, CheckCircle2, AlertCircle, CalendarClock } from 'lucide-react';
import { fetchUserDashboard } from '../redux/slices/dashboardSlice';
import StatCard from '../components/StatCard';
import { CardSkeleton } from '../components/Skeleton';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { formatDate } from '../utils/formatters';

export default function UserDashboardPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { stats, upcomingTasks, loading, error } = useSelector((state) => state.dashboard);

  useEffect(() => {
    dispatch(fetchUserDashboard());
  }, [dispatch]);

  if (loading && !stats) {
    return <CardSkeleton count={4} />;
  }

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Welcome, {user?.fullName}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {user?.designation} • {user?.department} ({user?.employeeId})
          </p>
        </div>
        <Link
          to="/my-tasks"
          className="inline-flex items-center justify-center rounded-lg bg-[#008080] px-4 py-2 text-xs font-semibold text-white hover:bg-[#006666]"
        >
          View All My Tasks
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Assigned Tasks" value={stats?.totalTasks ?? 0} icon={ClipboardList} accent="teal" />
        <StatCard title="Pending" value={stats?.pendingTasks ?? 0} icon={Clock} accent="amber" />
        <StatCard title="Completed" value={stats?.completedTasks ?? 0} icon={CheckCircle2} accent="emerald" />
        <StatCard title="Overdue" value={stats?.overdueTasks ?? 0} icon={AlertCircle} accent="rose" />
      </div>

      <div className="rounded-xl bg-white p-6 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#008080]" />
            Upcoming & Active Deadlines
          </h3>
          <Link to="/my-tasks" className="text-xs font-medium text-[#008080] hover:underline">
            Manage tasks
          </Link>
        </div>

        {upcomingTasks.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">
            You have no pending or in-progress tasks.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {upcomingTasks.map((task) => (
              <div key={task._id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{task.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Due: {formatDate(task.dueDate)} • Progress: {task.progress}%
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={task.priority} />
                  <StatusBadge status={task.status} isOverdue={task.isOverdue} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
