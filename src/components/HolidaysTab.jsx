import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { createId } from '../constants/defaults';
import { parseLocalDate } from '../utils/classes';
import { Button, Card, Row, SectionTitle } from './ui';

function formatRange(start, end) {
  const startDate = parseLocalDate(start);
  const endDate = parseLocalDate(end || start);
  if (!startDate) return start;

  const fmt = (date) =>
    date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  if (!endDate || start === end) {
    return startDate.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  const diffDays = Math.round((endDate - startDate) / 86_400_000) + 1;
  return `${fmt(startDate)} to ${fmt(endDate)} (${diffDays} days)`;
}

const inputClass =
  'mt-2 min-h-[48px] w-full rounded-[16px] border border-border bg-surface px-4 text-base text-ink placeholder:text-muted focus:border-forest focus:outline-none';

export default function HolidaysTab({ holidays, onAddHoliday, onDeleteHoliday }) {
  const [label, setLabel] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [error, setError] = useState('');

  const handleStartChange = (nextStart) => {
    setStart(nextStart);
    if (!end || end === start) {
      setEnd(nextStart);
    }
    if (error) setError('');
  };

  const handleAdd = (e) => {
    e.preventDefault();

    if (!start) {
      setError('Pick a start date first.');
      return;
    }

    const effectiveEnd = end || start;
    if (effectiveEnd < start) {
      setError('End date cannot be before start date.');
      return;
    }

    onAddHoliday({
      id: createId(),
      start,
      end: effectiveEnd,
      label: label.trim() || 'Day off',
    });

    setLabel('');
    setStart('');
    setEnd('');
    setError('');
  };

  const sortedHolidays = [...holidays].sort((a, b) => {
    const startCmp = a.start.localeCompare(b.start);
    return startCmp !== 0 ? startCmp : (a.end || a.start).localeCompare(b.end || b.start);
  });

  return (
    <div className="space-y-6">
      <Card>
        <SectionTitle>Add days off</SectionTitle>
        <p className="mt-1 text-xs font-normal text-muted">
          Classes on these dates are skipped. Existing marked records are kept.
        </p>

        <form onSubmit={handleAdd} className="mt-4 space-y-4" noValidate>
          <div>
            <label htmlFor="holiday-label" className="block text-sm font-semibold text-ink">
              Label
            </label>
            <input
              id="holiday-label"
              type="text"
              placeholder="Mid-semester break"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                if (error) setError('');
              }}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="holiday-start" className="block text-sm font-semibold text-ink">
                Start date
              </label>
              <input
                id="holiday-start"
                type="date"
                value={start}
                onChange={(e) => handleStartChange(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="holiday-end" className="block text-sm font-semibold text-ink">
                End date
              </label>
              <input
                id="holiday-end"
                type="date"
                min={start || undefined}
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

          <Button type="submit" variant="primary" className="w-full">
            Add day off
          </Button>
        </form>
      </Card>

      <section className="space-y-3">
        <SectionTitle>Scheduled days off ({sortedHolidays.length})</SectionTitle>

        {sortedHolidays.length === 0 ? (
          <Card>
            <p className="text-sm font-normal text-muted">No days off scheduled yet.</p>
          </Card>
        ) : (
          <Card className="p-2">
            <ul className="divide-y divide-border">
              {sortedHolidays.map((holiday) => (
                <li key={holiday.id} className="rounded-[16px] px-4 py-1">
                  <Row>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-ink">{holiday.label}</p>
                      <p className="mt-1 text-xs font-normal text-muted">
                        {formatRange(holiday.start, holiday.end)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteHoliday(holiday.id)}
                      aria-label={`Delete ${holiday.label}`}
                      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-muted hover:bg-cream hover:text-ink"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </Row>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}
