import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Users,
  UserCheck,
  UserX,
  CheckSquare,
  Clock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Tooltip,
  Cell,
  Legend,
} from 'recharts';
import { fetchAdminDashboard } from '../redux/slices/dashboardSlice';
import StatCard from '../components/StatCard';
import { CardSkeleton } from '../components/Skeleton';
import { formatDateTime } from '../utils/formatters';

export default function AdminDashboardPage() {
  const dispatch = useDispatch();
  const {
    stats,
    statusDistribution,
    recentActivities,
    departmentStats,
    employeePerformance,
    loading,
    error,
  } = useSelector((state) => state.dashboard);

  useEffect(() => {
    dispatch(fetchAdminDashboard());
  }, [dispatch]);

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={4} />
        <CardSkeleton count={4} />
      </div>
    );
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
      <div>
        <h2 className="text-xl font-bold text-slate-900">Super Admin Dashboard</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time organizational overview and task performance metrics
        </p>
      </div>

      {/* User & Task Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Users" value={stats?.totalUsers ?? 0} icon={Users} accent="teal" />
        <StatCard title="Active Users" value={stats?.activeUsers ?? 0} icon={UserCheck} accent="emerald" />
        <StatCard title="Inactive Users" value={stats?.inactiveUsers ?? 0} icon={UserX} accent="rose" />
        <StatCard
          title="Completion Rate"
          value={`${stats?.completionPercentage ?? 0}%`}
          subtitle={`${stats?.completedTasks ?? 0} of ${stats?.totalTasks ?? 0} tasks`}
          icon={TrendingUp}
          accent="teal"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Tasks" value={stats?.totalTasks ?? 0} icon={CheckSquare} accent="slate" />
        <StatCard title="Pending Tasks" value={stats?.pendingTasks ?? 0} icon={Clock} accent="amber" />
        <StatCard title="In Progress" value={stats?.inProgressTasks ?? 0} icon={Loader2} accent="sky" />
        <StatCard title="Overdue Tasks" value={stats?.overdueTasks ?? 0} icon={AlertCircle} accent="rose" />
      </div>

      {/* Charts & Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-6 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Task Status Distribution</h3>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#008080]" />
              Live DB Counts
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                >
                  {statusDistribution.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" height={32} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white p-6 border border-slate-200/80 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Recent Activities</h3>
          {recentActivities.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No recent activity recorded.</p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {recentActivities.map((act) => (
                <div
                  key={act._id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/60 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800">{act.action.replace(/_/g, ' ')}</p>
                    <p className="text-xs text-slate-600 mt-0.5 truncate">{act.details}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      By {act.performedBy?.fullName || 'System'}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {formatDateTime(act.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Department & Employee Performance Analytics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-6 border border-slate-200/80 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Department Statistics</h3>
          {departmentStats.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No department data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="py-2 font-semibold">Department</th>
                    <th className="py-2 font-semibold">Employees</th>
                    <th className="py-2 font-semibold">Tasks</th>
                    <th className="py-2 font-semibold">Completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {departmentStats.map((d) => (
                    <tr key={d._id}>
                      <td className="py-2.5 font-medium text-slate-800">{d._id}</td>
                      <td className="py-2.5 text-slate-600">{d.employeeCount}</td>
                      <td className="py-2.5 text-slate-600">{d.totalTasks}</td>
                      <td className="py-2.5 font-semibold text-[#008080]">{d.completedTasks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-white p-6 border border-slate-200/80 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Employee Performance</h3>
          {employeePerformance.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No employee performance data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="py-2 font-semibold">Employee</th>
                    <th className="py-2 font-semibold">Assigned</th>
                    <th className="py-2 font-semibold">Completed</th>
                    <th className="py-2 font-semibold">Overdue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employeePerformance.map((emp) => (
                    <tr key={emp._id}>
                      <td className="py-2.5">
                        <p className="font-medium text-slate-800">{emp.fullName}</p>
                        <p className="text-[11px] text-slate-400">{emp.department}</p>
                      </td>
                      <td className="py-2.5 text-slate-600">{emp.totalTasks}</td>
                      <td className="py-2.5 font-semibold text-emerald-600">{emp.completedTasks}</td>
                      <td className="py-2.5 font-semibold text-rose-600">{emp.overdueTasks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
