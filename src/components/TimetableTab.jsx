import { useState } from 'react';
import { Clock, Plus, Trash2, BookOpen } from 'lucide-react';
import { DAYS, createId } from '../constants/defaults';

export default function TimetableTab({
  subjects,
  timetable,
  onAddSlot,
  onDeleteSlot,
  onGoToSubjects,
}) {
  const [selectedDay, setSelectedDay] = useState('Mon');
  const [subjectId, setSubjectId] = useState('');
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('10:00');
  const [error, setError] = useState('');

  const effectiveSubjectId =
    subjects.some((s) => s.id === subjectId) ? subjectId : (subjects[0]?.id ?? '');

  const daySlots = timetable[selectedDay] ?? [];
  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  const handleAddSlot = (e) => {
    e.preventDefault();

    if (!effectiveSubjectId) {
      setError('Please add at least one subject first.');
      return;
    }

    if (!start || !end) {
      setError('Please enter both start and end times.');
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

  return (
    <div className="space-y-4">
      {/* Day selector pills */}
      <div
        role="tablist"
        aria-label="Days of the week"
        className="grid grid-cols-6 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm"
      >
        {DAYS.map((day) => {
          const isSelected = day === selectedDay;
          const count = (timetable[day] ?? []).length;

          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setSelectedDay(day);
                setError('');
              }}
              className={`flex min-h-12 flex-col items-center justify-center rounded-xl px-1 py-1.5 text-xs font-semibold transition ${
                isSelected
                  ? 'bg-green-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{day}</span>
              <span
                className={`mt-0.5 text-[10px] font-medium ${
                  isSelected ? 'text-green-100' : 'text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Add slot card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Add {selectedDay} Class</h2>

        {subjects.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
            <BookOpen className="mx-auto h-7 w-7 text-green-600/70" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              Add subjects before building your timetable
            </p>
            <button
              type="button"
              onClick={onGoToSubjects}
              className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-green-600 px-4 text-sm font-semibold text-white transition hover:bg-green-700"
            >
              Go to Subjects
            </button>
          </div>
        ) : (
          <form onSubmit={handleAddSlot} className="mt-3 space-y-3" noValidate>
            <div>
              <label htmlFor="slot-subject" className="block text-sm font-medium text-slate-700">
                Subject
              </label>
              <select
                id="slot-subject"
                value={effectiveSubjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  if (error) setError('');
                }}
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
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
                <label htmlFor="slot-start" className="block text-sm font-medium text-slate-700">
                  Start Time
                </label>
                <input
                  id="slot-start"
                  type="time"
                  value={start}
                  onChange={(e) => {
                    setStart(e.target.value);
                    if (error) setError('');
                  }}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="slot-end" className="block text-sm font-medium text-slate-700">
                  End Time
                </label>
                <input
                  id="slot-end"
                  type="time"
                  value={end}
                  onChange={(e) => {
                    setEnd(e.target.value);
                    if (error) setError('');
                  }}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 text-base font-semibold text-white shadow-sm transition hover:bg-green-700 active:scale-[0.99]"
            >
              <Plus className="h-5 w-5" />
              Add Slot to {selectedDay}
            </button>
          </form>
        )}
      </section>

      {/* Day slots list */}
      <section className="space-y-3">
        <h2 className="px-1 text-sm font-semibold tracking-wide text-slate-600 uppercase">
          {selectedDay} Schedule ({daySlots.length})
        </h2>

        {daySlots.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Clock className="mx-auto h-9 w-9 text-green-600/60" />
            <p className="mt-2 text-sm font-medium text-slate-700">No classes on {selectedDay}</p>
            <p className="mt-1 text-xs text-slate-500">
              Use the form above to add a class slot.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {daySlots.map((slot) => {
              const subject = subjectById.get(slot.subjectId);

              return (
                <li
                  key={slot.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-slate-900">
                      {subject ? subject.name : 'Unknown subject'}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                      <Clock className="h-3.5 w-3.5" />
                      {slot.start} – {slot.end}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteSlot(selectedDay, slot.id)}
                    aria-label={`Delete ${subject?.name ?? 'slot'} at ${slot.start}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
