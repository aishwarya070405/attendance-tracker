import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Trash2 } from 'lucide-react';
import { formatDateHeading, getWeekdayKey } from '../utils/classes';
import { Card } from './ui';

const STATUS_OPTIONS = [
  { value: 'present', label: 'Present', activeClass: 'bg-healthy-fill border-healthy-border text-ink' },
  { value: 'absent', label: 'Absent', activeClass: 'bg-wilted-fill border-wilted-border text-ink' },
  { value: 'cancelled', label: 'No class', activeClass: 'bg-cream border-border text-ink' },
];

export default function AlreadyMarkedSection({
  subjects,
  timetable,
  records,
  now,
  onUpdateStatus,
  onDeleteRecord,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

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

  return (
    <section className="pt-2">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex min-h-[48px] w-full items-center justify-between rounded-[24px] border border-border bg-surface px-6 py-3 text-left text-sm font-semibold text-ink shadow-[0_8px_24px_rgba(18,38,27,0.08)]"
      >
        <span>Already marked ({sortedRecords.length})</span>
        <ChevronDown
          className={`h-4 w-4 text-muted transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-3">
              {sortedRecords.length === 0 ? (
                <Card>
                  <p className="text-sm font-normal text-muted">No marked classes yet.</p>
                </Card>
              ) : (
                <Card className="p-2">
                  <ul className="divide-y divide-border">
                    {sortedRecords.map(({ record, slot }) => {
                      const subject = subjectById.get(record.subjectId);
                      const subjectName = subject ? subject.name : 'Deleted subject';
                      const dateLabel = formatDateHeading(record.date, now);

                      return (
                        <li
                          key={`${record.date}__${record.slotId}`}
                          className="rounded-[16px] p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-base font-semibold text-ink">
                                {subjectName}
                              </p>
                              <p className="mt-1 text-xs font-normal text-muted">
                                {dateLabel} · {slot ? `${slot.start} – ${slot.end}` : 'Slot removed'}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => onDeleteRecord(record)}
                              aria-label={`Remove record for ${subjectName} on ${record.date}`}
                              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-muted hover:bg-cream hover:text-ink"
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
                                  className={`min-h-[44px] rounded-full border px-2 text-xs font-semibold transition-colors ${
                                    isActive
                                      ? option.activeClass
                                      : 'border-border bg-surface text-muted hover:bg-cream'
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
                </Card>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
