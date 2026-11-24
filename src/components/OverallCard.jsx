import { STATUS_STYLES, getAttendanceMessage } from '../utils/statDisplay';

export default function OverallCard({ overall, target }) {
  const style = STATUS_STYLES[overall.status] ?? STATUS_STYLES.neutral;
  const StatusIcon = style.icon;
  const hasClasses = overall.held > 0;
  const fillWidth = hasClasses ? Math.min(100, Math.max(0, overall.percentage)) : 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Overall Attendance
          </p>
          {hasClasses ? (
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className={`text-3xl font-extrabold tracking-tight ${style.textClass}`}>
                {overall.percentage}%
              </span>
              <span className="text-sm font-medium text-slate-500">
                {overall.attended} / {overall.held}
              </span>
            </div>
          ) : (
            <p className="mt-1.5 text-base font-semibold text-slate-600">
              No classes recorded yet
            </p>
          )}
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${style.badgeClass}`}
        >
          <StatusIcon className="h-3.5 w-3.5" />
          <span>{style.label}</span>
        </span>
      </div>

      <div className="mt-4">
        <div className="relative h-3 w-full overflow-visible rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${style.barClass}`}
            style={{ width: `${fillWidth}%` }}
          />
          <div
            aria-label={`Target ${target}%`}
            title={`Target: ${target}%`}
            className="absolute -top-1 -bottom-1 w-0.5 bg-slate-800"
            style={{ left: `${target}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span>0%</span>
          <span>Target: {target}%</span>
          <span>100%</span>
        </div>
      </div>

      <p className={`mt-3 text-sm font-semibold ${style.textClass}`}>
        {getAttendanceMessage(overall, target)}
      </p>
    </section>
  );
}
