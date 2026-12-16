import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DAYS, createId } from '../constants/defaults';
import { Button, Card, PillTabs, Row, SectionTitle } from './ui';

const FULL_DAY_NAMES = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};

const inputClass =
  'mt-2 min-h-[48px] w-full rounded-[16px] border border-border bg-surface px-4 text-base text-ink focus:border-forest focus:outline-none';

export default function TimetableTab({
  subjects,
  timetable,
  onAddSlot,
  onDeleteSlot,
  onGoToSubjects,
  selectedDay: controlledDay,
  onSelectDay,
  compact = false,
  onNoClassesToday,
}) {
  const [internalDay, setInternalDay] = useState('Mon');
  const [subjectId, setSubjectId] = useState('');
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('10:00');
  const [error, setError] = useState('');

  const selectedDay = controlledDay ?? internalDay;
  const setSelectedDay = (day) => {
    setError('');
    if (onSelectDay) {
      onSelectDay(day);
    } else {
      setInternalDay(day);
    }
  };

  const effectiveSubjectId =
    subjects.some((s) => s.id === subjectId) ? subjectId : (subjects[0]?.id ?? '');

  const daySlots = timetable[selectedDay] ?? [];
  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  const dayTabs = DAYS.map((day) => ({
    id: day,
    label: `${day} (${(timetable[day] ?? []).length})`,
  }));

  const handleAddSlot = (e) => {
    e.preventDefault();

    if (!effectiveSubjectId) {
      setError('Add at least one subject first.');
      return;
    }

    if (!start || !end) {
      setError('Enter both start and end times.');
      return;
    }

    if (end < start) {
      setError('End time cannot be before start time.');
      return;
    }

    if (end === start) {
      setError('End time must be after start time.');
      return;
    }

    onAddSlot(selectedDay, {
      id: createId(),
      subjectId: effectiveSubjectId,
      start,
      end,
    });
    setError('');
  };

  const formContent =
    subjects.length === 0 ? (
      <div className="space-y-3">
        <p className="text-sm font-normal text-muted">
          Add subjects first to build your weekly schedule.
        </p>
        {onGoToSubjects && (
          <Button variant="primary" onClick={onGoToSubjects}>
            Go to Subjects
          </Button>
        )}
      </div>
    ) : (
      <form onSubmit={handleAddSlot} className="space-y-4" noValidate>
        <div>
          <label htmlFor="slot-subject" className="block text-sm font-semibold text-ink">
            Subject
          </label>
          <select
            id="slot-subject"
            value={effectiveSubjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              if (error) setError('');
            }}
            className={inputClass}
          >
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="slot-start" className="block text-sm font-semibold text-ink">
              Start time
            </label>
            <input
              id="slot-start"
              type="time"
              value={start}
              onChange={(e) => {
                setStart(e.target.value);
                if (error) setError('');
              }}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="slot-end" className="block text-sm font-semibold text-ink">
              End time
            </label>
            <input
              id="slot-end"
              type="time"
              value={end}
              onChange={(e) => {
                setEnd(e.target.value);
                if (error) setError('');
              }}
              className={inputClass}
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-[16px] border border-border bg-cream px-4 py-2 text-sm font-semibold text-ink"
          >
            {error}
          </p>
        )}

        <div className={onNoClassesToday ? 'grid grid-cols-2 gap-2' : ''}>
          <Button type="submit" variant={compact ? 'secondary' : 'primary'} className="w-full">
            Add class
          </Button>
          {onNoClassesToday && (
            <Button type="button" variant="secondary" onClick={onNoClassesToday}>
              No classes
            </Button>
          )}
        </div>
      </form>
    );

  const listContent =
    daySlots.length === 0 ? (
      <p className="text-sm font-normal text-muted">
        No classes on {FULL_DAY_NAMES[selectedDay] ?? selectedDay}.
      </p>
    ) : (
      <ul className="divide-y divide-border rounded-[16px] border border-border bg-cream/60 px-3">
        {daySlots.map((slot) => {
          const subject = subjectById.get(slot.subjectId);

          return (
            <li key={slot.id}>
              <Row>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {subject ? subject.name : 'Unknown subject'}
                  </p>
                  <p className="mt-1 text-xs font-normal text-muted">
                    {slot.start} – {slot.end}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteSlot(selectedDay, slot.id)}
                  aria-label={`Delete ${subject?.name ?? 'class'} at ${slot.start}`}
                  className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Row>
            </li>
          );
        })}
      </ul>
    );

  if (compact) {
    return (
      <div className="space-y-4">
        <PillTabs
          tabs={dayTabs}
          activeId={selectedDay}
          onChange={setSelectedDay}
          ariaLabel="Days of the week"
        />
        {formContent}
        <div className="space-y-2">
          <SectionTitle>
            {FULL_DAY_NAMES[selectedDay]} ({daySlots.length})
          </SectionTitle>
          {listContent}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PillTabs
        tabs={dayTabs}
        activeId={selectedDay}
        onChange={setSelectedDay}
        ariaLabel="Days of the week"
      />

      <Card>
        <SectionTitle>Add {selectedDay} class</SectionTitle>
        <div className="mt-4">{formContent}</div>
      </Card>

      <section className="space-y-3">
        <SectionTitle>
          {selectedDay} schedule ({daySlots.length})
        </SectionTitle>

        {daySlots.length === 0 ? (
          <Card>{listContent}</Card>
        ) : (
          <Card className="p-2">{listContent}</Card>
        )}
      </section>
    </div>
  );
}
