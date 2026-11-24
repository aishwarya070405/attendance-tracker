import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Slash,
  X,
} from 'lucide-react';
import { formatDateHeading } from '../utils/classes';

function getSetupStatus(state) {
  const hasSubjects = state.subjects.length > 0;
  const { start, end, trackingStart } = state.semester;
  const hasSemesterDates = Boolean(start && end && trackingStart);
  const validSemesterDates =
    hasSemesterDates && end >= start && trackingStart >= start && trackingStart <= end;
  const hasTimetable = Object.values(state.timetable).some((slots) => slots.length > 0);

  const missing = [];
  if (!hasSubjects) {
    missing.push({
      tab: 'subjects',
      title: 'Add your subjects',
      detail: 'Add at least one subject to start tracking attendance.',
      cta: 'Go to Subjects',
    });
  }
  if (!validSemesterDates) {
    missing.push({
      tab: 'semester',
      title: hasSemesterDates ? 'Fix semester date range' : 'Set semester dates',
      detail: 'Pick your semester start, end, and tracking start dates.',
      cta: 'Go to Semester',
    });
  }
  if (!hasTimetable) {
    missing.push({
      tab: 'timetable',
      title: 'Add weekly timetable',
      detail: 'Add at least one class slot in your Mon–Sat schedule.',
      cta: 'Go to Timetable',
    });
  }

  return missing;
}

function groupByDate(instances) {
  const groups = [];
  const byDate = new Map();

  for (const instance of instances) {
    let list = byDate.get(instance.date);
    if (!list) {
      list = [];
      byDate.set(instance.date, list);
      groups.push({ date: instance.date, items: list });
    }
    list.push(instance);
  }

  return groups;
}

export default function PendingTab({
  state,
  pendingClasses,
  now,
  onMarkClass,
  onMarkDayPresent,
  onNavigate,
}) {
  const missingSetup = getSetupStatus(state);

  if (missingSetup.length > 0) {
    const first = missingSetup[0];

    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Finish setup to see classes</h2>
            <p className="mt-1 text-sm text-slate-500">
              Complete the remaining setup step{missingSetup.length > 1 ? 's' : ''} below so we know
              which classes to show here.
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-2.5">
          {missingSetup.map((step) => (
            <li key={step.tab}>
              <button
                type="button"
                onClick={() => onNavigate(step.tab)}
                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition hover:border-green-300 hover:bg-green-50"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{step.title}</p>
                  <p className="text-xs text-slate-500">{step.detail}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-green-600" />
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => onNavigate(first.tab)}
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 text-base font-semibold text-white shadow-sm transition hover:bg-green-700"
        >
          {first.cta}
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>
    );
  }

  if (pendingClasses.length === 0) {
    return (
      <section className="rounded-2xl border border-green-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50 text-green-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="mt-3 text-lg font-bold text-slate-900">All caught up!</h2>
        <p className="mt-1 text-sm text-slate-500">
          You have no unmarked past classes right now.
        </p>
      </section>
    );
  }

  const subjectById = new Map(state.subjects.map((s) => [s.id, s]));
  const dateGroups = groupByDate(pendingClasses);

  return (
    <div className="space-y-5">
      {dateGroups.map(({ date, items }) => {
        const heading = formatDateHeading(date, now);
        const showSubDate = heading === 'Today' || heading === 'Yesterday';

        return (
          <section key={date} className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <div>
                <h2 className="text-sm font-bold text-slate-800">{heading}</h2>
                {showSubDate && <p className="text-xs text-slate-400">{date}</p>}
              </div>

              <button
                type="button"
                onClick={() => onMarkDayPresent(items)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 transition hover:bg-green-100 active:scale-[0.98]"
              >
                <CheckCheck className="h-4 w-4" />
                Mark all present
              </button>
            </div>

            <ul className="space-y-2.5">
              {items.map((item) => {
                const subject = subjectById.get(item.subjectId);

                return (
                  <li
                    key={`${item.date}__${item.slotId}`}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold text-slate-900">
                          {subject ? subject.name : 'Unknown subject'}
                        </h3>
                        <p className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-slate-500" />
                          {item.start} – {item.end}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3.5 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => onMarkClass(item, 'present')}
                        className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-2 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 active:scale-[0.98]"
                      >
                        <Check className="h-4 w-4 shrink-0" />
                        <span>Present</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onMarkClass(item, 'absent')}
                        className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 active:scale-[0.98]"
                      >
                        <X className="h-4 w-4 shrink-0" />
                        <span>Absent</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onMarkClass(item, 'cancelled')}
                        className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 active:scale-[0.98]"
                      >
                        <Slash className="h-3.5 w-3.5 shrink-0" />
                        <span>No class</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
