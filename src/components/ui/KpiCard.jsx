const TONES = {
  green: {
    iconBg: 'bg-dairy-100 text-dairy-700',
    accent: 'border-l-4 border-l-dairy-600',
  },
  emerald: {
    iconBg: 'bg-emerald-100 text-emerald-700',
    accent: 'border-l-4 border-l-emerald-600',
  },
  teal: {
    iconBg: 'bg-teal-100 text-teal-700',
    accent: 'border-l-4 border-l-teal-600',
  },
  slate: {
    iconBg: 'bg-slate-100 text-slate-700',
    accent: 'border-l-4 border-l-slate-500',
  },
  amber: {
    iconBg: 'bg-amber-100 text-amber-700',
    accent: 'border-l-4 border-l-amber-500',
  },
  rose: {
    iconBg: 'bg-rose-100 text-rose-700',
    accent: 'border-l-4 border-l-rose-500',
  },
};

export default function KpiCard({ title, value, subtitle, icon: Icon, tone = 'green' }) {
  const styles = TONES[tone] || TONES.green;

  return (
    <div
      className={`card p-5 hover:shadow-card-hover transition-shadow ${styles.accent}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
            {title}
          </p>
          <p className="mt-2 text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 truncate">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs font-medium text-slate-500 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${styles.iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
