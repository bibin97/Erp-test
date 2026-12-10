import { useState, useEffect } from 'react';
import api from '../services/api';
import { TableSkeleton } from '../components/Skeleton';
import { formatDateTime } from '../utils/formatters';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLogs = async () => {
      try {
        const { data } = await api.get('/audit-logs?limit=30');
        setLogs(data.data.logs || []);
      } catch {
        setLogs([]);
      } finally {
        setLoading(false);
      }
    };
    loadLogs();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Audit Logs</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          System-wide security and operational activity trail
        </p>
      </div>

      <div className="rounded-xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={4} />
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">No audit logs found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Details</th>
                  <th className="px-4 py-3 font-semibold">Performed By</th>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-[#008080]">
                      {log.action.replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{log.details}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {log.performedBy?.fullName || 'System'} ({log.performedBy?.employeeId || '—'})
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDateTime(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
