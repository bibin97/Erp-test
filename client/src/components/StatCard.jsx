export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'teal' }) {
  const accentStyles = {
    teal: 'bg-teal-50 text-[#008080]',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    sky: 'bg-sky-50 text-sky-600',
    rose: 'bg-rose-50 text-rose-600',
    slate: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="rounded-xl bg-white p-5 border border-slate-200/80 shadow-xs flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${accentStyles[accent] || accentStyles.teal}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}
