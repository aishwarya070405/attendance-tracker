import { STATUS_STYLES, getAttendanceMessage } from '../utils/statDisplay';

export default function SubjectStatCard({ stat, target }) {
  const style = STATUS_STYLES[stat.status] ?? STATUS_STYLES.neutral;
  const StatusIcon = style.icon;
  const hasClasses = stat.held > 0;
  const fillWidth = hasClasses ? Math.min(100, Math.max(0, stat.percentage)) : 0;

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-slate-900">{stat.name}</h3>
          {hasClasses ? (
            <div className="mt-1 flex items-baseline gap-2">
              <span className={`text-xl font-bold ${style.textClass}`}>{stat.percentage}%</span>
              <span className="text-xs font-medium text-slate-500">
                {stat.attended} / {stat.held}
              </span>
            </div>
          ) : (
            <p className="mt-1 text-sm font-medium text-slate-500">No classes recorded yet</p>
          )}
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${style.badgeClass}`}
        >
          <StatusIcon className="h-3.5 w-3.5" />
          <span>{style.label}</span>
        </span>
      </div>

      <div className="relative mt-3 h-2.5 w-full overflow-visible rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-300 ${style.barClass}`}
          style={{ width: `${fillWidth}%` }}
        />
        <div
          aria-hidden="true"
          className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-slate-700/80"
          style={{ left: `${target}%` }}
        />
      </div>

      <p className={`mt-2.5 text-sm font-medium ${style.textClass}`}>
        {getAttendanceMessage(stat, target)}
      </p>
    </li>
  );
}
