import { AlertTriangle, ArrowRight, BookOpen } from 'lucide-react';
import OverallCard from './OverallCard';
import SubjectStatCard from './SubjectStatCard';

export default function StatsTab({ stats, pendingCount, onNavigate }) {
  const { target, subjects, overall } = stats;

  if (subjects.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <BookOpen className="mx-auto h-9 w-9 text-green-600/60" />
        <h2 className="mt-2 text-base font-semibold text-slate-900">No subjects yet</h2>
        <p className="mt-1 text-xs text-slate-500">
          Add your subjects first to view attendance percentages and bunk insights.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('subjects')}
          className="mt-4 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700"
        >
          Go to Subjects
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>
    );
  }

  const sortedSubjects = [...subjects].sort((a, b) => {
    if (a.held === 0 && b.held === 0) return a.name.localeCompare(b.name);
    if (a.held === 0) return 1;
    if (b.held === 0) return -1;
    const pctCmp = a.percentage - b.percentage;
    return pctCmp !== 0 ? pctCmp : a.name.localeCompare(b.name);
  });

  return (
    <div className="space-y-4">
      {pendingCount > 0 && (
        <section
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-amber-900"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-xs font-medium leading-relaxed">
              {pendingCount} {pendingCount === 1 ? 'class is' : 'classes are'} still unmarked and
              not counted.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pending')}
            className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl bg-amber-600 px-3 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            Go to Pending
          </button>
        </section>
      )}

      <OverallCard overall={overall} target={target} />

      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold tracking-wide text-slate-600 uppercase">
            By Subject ({sortedSubjects.length})
          </h2>
          <span className="text-xs text-slate-400">Lowest first</span>
        </div>

        <ul className="space-y-3">
          {sortedSubjects.map((stat) => (
            <SubjectStatCard key={stat.subjectId} stat={stat} target={target} />
          ))}
        </ul>
      </section>
    </div>
  );
}
