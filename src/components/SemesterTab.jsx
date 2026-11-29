import { useEffect, useState } from 'react';
import { Card, SectionTitle } from './ui';

function getSemesterValidation(semester) {
  const errors = [];
  const { start, end, trackingStart } = semester;

  if (start && end && end < start) {
    errors.push('Semester end date cannot be before the start date.');
  }

  if (trackingStart && start && trackingStart < start) {
    errors.push('Tracking start date cannot be before the semester start date.');
  }

  if (trackingStart && end && trackingStart > end) {
    errors.push('Tracking start date cannot be after the semester end date.');
  }

  return errors;
}

const inputClass =
  'mt-2 min-h-[48px] w-full rounded-[16px] border border-border bg-surface px-4 text-base text-ink focus:border-forest focus:outline-none';

export default function SemesterTab({ semester, target = 75, onChangeSemester, onChangeTarget }) {
  const [targetDraft, setTargetDraft] = useState(String(target));
  const [targetError, setTargetError] = useState('');

  useEffect(() => {
    setTargetDraft(String(target));
  }, [target]);

  const errors = getSemesterValidation(semester);
  const allSet = Boolean(semester.start && semester.end && semester.trackingStart);
  const isValid = allSet && errors.length === 0;

  const updateField = (field, value) => {
    onChangeSemester({
      ...semester,
      [field]: value,
    });
  };

  const handleTargetChange = (raw) => {
    setTargetDraft(raw);
    if (raw.trim() === '') {
      setTargetError('Enter a target between 1 and 99.');
      return;
    }

    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 99) {
      setTargetError('Target must be a whole number from 1 to 99.');
      return;
    }

    setTargetError('');
    onChangeTarget(parsed);
  };

  const handleTargetBlur = () => {
    const parsed = Number(targetDraft);
    if (targetDraft.trim() === '' || !Number.isInteger(parsed) || parsed < 1 || parsed > 99) {
      setTargetDraft(String(target));
      setTargetError('');
    }
  };

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <SectionTitle>Semester dates</SectionTitle>

        <div>
          <label htmlFor="semester-start" className="block text-sm font-semibold text-ink">
            Semester start date
          </label>
          <input
            id="semester-start"
            type="date"
            value={semester.start}
            onChange={(e) => updateField('start', e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="semester-end" className="block text-sm font-semibold text-ink">
            Semester end date
          </label>
          <input
            id="semester-end"
            type="date"
            min={semester.start || undefined}
            value={semester.end}
            onChange={(e) => updateField('end', e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="tracking-start" className="block text-sm font-semibold text-ink">
            Tracking start date
          </label>
          <p className="mt-1 text-xs font-normal text-muted">
            Classes before this date use each subject&apos;s starting counts.
          </p>
          <input
            id="tracking-start"
            type="date"
            min={semester.start || undefined}
            max={semester.end || undefined}
            value={semester.trackingStart}
            onChange={(e) => updateField('trackingStart', e.target.value)}
            className={inputClass}
          />
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <label htmlFor="target-percentage" className="block text-sm font-semibold text-ink">
              Attendance target (%)
            </label>
            <p className="mt-1 text-xs font-normal text-muted">
              Whole number from 1 to 99. Default is 75%.
            </p>
          </div>

          <input
            id="target-percentage"
            type="number"
            min="1"
            max="99"
            step="1"
            inputMode="numeric"
            value={targetDraft}
            onChange={(e) => handleTargetChange(e.target.value)}
            onBlur={handleTargetBlur}
            className="min-h-[48px] w-24 shrink-0 rounded-[16px] border border-border bg-surface px-3 text-center text-base font-semibold text-ink focus:border-forest focus:outline-none"
          />
        </div>

        {targetError && (
          <p
            role="alert"
            className="rounded-[16px] border border-border bg-cream px-4 py-2 text-xs font-semibold text-ink"
          >
            {targetError}
          </p>
        )}
      </Card>

      {errors.length > 0 && (
        <Card>
          <ul role="alert" className="space-y-1 text-sm font-semibold text-ink">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </Card>
      )}

      {isValid && (
        <p className="text-xs font-normal text-muted">
          Saved: {semester.start} to {semester.end}, tracking from {semester.trackingStart}.
        </p>
      )}
    </div>
  );
}
