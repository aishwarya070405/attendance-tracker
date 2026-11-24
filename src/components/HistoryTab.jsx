import { Clock, History, Trash2 } from 'lucide-react';
import { formatDateHeading, getWeekdayKey } from '../utils/classes';

const STATUS_OPTIONS = [
  {
    value: 'present',
    label: 'Present',
    activeClass: 'bg-green-600 text-white border-green-600 shadow-sm',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:bg-green-50 hover:text-green-700',
  },
  {
    value: 'absent',
    label: 'Absent',
    activeClass: 'bg-red-600 text-white border-red-600 shadow-sm',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:bg-red-50 hover:text-red-700',
  },
  {
    value: 'cancelled',
    label: 'No class',
    activeClass: 'bg-slate-700 text-white border-slate-700 shadow-sm',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-800',
  },
];

export default function HistoryTab({
  subjects,
  timetable,
  records,
  now,
  onUpdateStatus,
  onDeleteRecord,
}) {
  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  const findSlot = (dateStr, slotId) => {
    const weekdayKey = getWeekdayKey(dateStr);
    if (!weekdayKey) return null;
    return (timetable[weekdayKey] ?? []).find((slot) => slot.id === slotId) ?? null;
  };

  const sortedRecords = records
    .map((record, index) => ({
      record,
      index,
      slot: findSlot(record.date, record.slotId),
    }))
    .sort((a, b) => {
      const dateCmp = b.record.date.localeCompare(a.record.date);
      if (dateCmp !== 0) return dateCmp;

      const startA = a.slot?.start ?? '';
      const startB = b.slot?.start ?? '';
      const startCmp = startB.localeCompare(startA);
      if (startCmp !== 0) return startCmp;

      return b.index - a.index;
    });

  if (sortedRecords.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <History className="mx-auto h-9 w-9 text-green-600/60" />
        <p className="mt-2 text-sm font-medium text-slate-700">No marked classes yet</p>
        <p className="mt-1 text-xs text-slate-500">
          Classes you mark in Pending will show up here so you can review or edit them anytime.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-sm font-semibold tracking-wide text-slate-600 uppercase">
          Marked Classes ({sortedRecords.length})
        </h2>
      </div>

      <ul className="space-y-2.5">
        {sortedRecords.map(({ record, slot }) => {
          const subject = subjectById.get(record.subjectId);
          const subjectName = subject ? subject.name : 'Deleted subject';
          const dateLabel = formatDateHeading(record.date, now);

          return (
            <li
              key={`${record.date}__${record.slotId}`}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-semibold text-slate-900">
                    {subjectName}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">{dateLabel}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {slot ? `${slot.start} – ${slot.end}` : 'Slot removed'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteRecord(record)}
                  aria-label={`Remove record for ${subjectName} on ${record.date}`}
                  title="Remove record (move back to pending)"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                {STATUS_OPTIONS.map((option) => {
                  const isActive = record.status === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => onUpdateStatus(record, option.value)}
                      aria-pressed={isActive}
                      className={`min-h-10 rounded-xl border px-2 text-xs font-semibold transition ${
                        isActive ? option.activeClass : option.idleClass
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
