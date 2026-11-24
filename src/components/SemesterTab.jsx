import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, AlertCircle, Target } from 'lucide-react';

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
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Semester Dates</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Set your semester span and the date you started tracking attendance here.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="semester-start" className="block text-sm font-medium text-slate-700">
              Semester Start Date
            </label>
            <input
              id="semester-start"
              type="date"
              value={semester.start}
              onChange={(e) => updateField('start', e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="semester-end" className="block text-sm font-medium text-slate-700">
              Semester End Date
            </label>
            <input
              id="semester-end"
              type="date"
              min={semester.start || undefined}
              value={semester.end}
              onChange={(e) => updateField('end', e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="tracking-start" className="block text-sm font-medium text-slate-700">
              Tracking Start Date
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              Classes before this date come from each subject&apos;s starting counts.
            </p>
            <input
              id="tracking-start"
              type="date"
              min={semester.start || undefined}
              max={semester.end || undefined}
              value={semester.trackingStart}
              onChange={(e) => updateField('trackingStart', e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <label htmlFor="target-percentage" className="block text-base font-semibold text-slate-900">
                Attendance Target (%)
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Minimum percentage needed (1–99). Default is 75%.
              </p>
            </div>
          </div>

          <div className="w-24 shrink-0">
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
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-center text-base font-semibold text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
            />
          </div>
        </div>

        {targetError && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {targetError}
          </p>
        )}
      </section>

      {errors.length > 0 && (
        <section
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <ul className="space-y-1 font-medium">
              {errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {isValid && (
        <section className="rounded-2xl border border-green-200 bg-green-50 p-4">
          <div className="flex items-start gap-2.5 text-green-800">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
            <div className="text-sm">
              <p className="font-semibold">Semester dates saved</p>
              <p className="mt-1 text-xs text-green-700">
                Running from <span className="font-medium">{semester.start}</span> to{' '}
                <span className="font-medium">{semester.end}</span>, tracking from{' '}
                <span className="font-medium">{semester.trackingStart}</span>.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
