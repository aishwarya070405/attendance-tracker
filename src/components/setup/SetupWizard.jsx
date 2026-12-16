import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { DAYS, SETUP_DRAFT_KEY, createId } from '../../constants/defaults';
import { validateBackup } from '../../utils/backup';
import {
  WIZARD_STEPS,
  buildStateFromDraft,
  createDraftFromState,
  createEmptyDraft,
  isSetupComplete,
  validateStep,
} from '../../utils/setup';
import Plant from '../Plant';
import SubjectsTab from '../SubjectsTab';
import TimetableTab from '../TimetableTab';
import HolidaysTab from '../HolidaysTab';
import { Button, Row } from '../ui';

const FULL_DAY_NAMES = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};

const STEP_HEADINGS = {
  welcome: "Welcome to Spare Leaf. Let's set up your classroom in a minute.",
  semester: 'When does your semester start and end?',
  subjects: 'Which subjects do you have this semester?',
  timetable: 'What does your week look like?',
  attendance: "What's the minimum attendance your college asks for?",
  catchup: 'Have you already been going to classes this semester?',
  holidays: 'Any days off coming up?',
  review: "Here's your garden",
};

function loadSavedDraft() {
  try {
    const raw = window.localStorage.getItem(SETUP_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.draft) return null;
    const stepIndex = Number.isInteger(parsed.stepIndex)
      ? Math.min(WIZARD_STEPS.length - 1, Math.max(0, parsed.stepIndex))
      : 0;
    const weekdayIndex = Number.isInteger(parsed.weekdayIndex)
      ? Math.min(DAYS.length - 1, Math.max(0, parsed.weekdayIndex))
      : 0;
    return {
      stepIndex,
      weekdayIndex,
      draft: { ...createEmptyDraft(), ...parsed.draft },
    };
  } catch {
    return null;
  }
}

function clearSavedDraft() {
  try {
    window.localStorage.removeItem(SETUP_DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}

function getPlantStageForStep(stepIndex) {
  if (stepIndex <= 1) return 1;
  if (stepIndex <= 4) return 2;
  if (stepIndex <= 6) return 3;
  return 4;
}

const inputClass =
  'mt-2 min-h-[48px] w-full rounded-[16px] border border-border bg-surface px-4 text-base text-ink placeholder:text-muted focus:border-forest focus:outline-none';

export default function SetupWizard({
  mode = 'first-run',
  initialState = null,
  onComplete,
  onImportBackup,
  onCancel,
}) {
  const isFirstRun = mode === 'first-run';

  const initialSetup = useMemo(() => {
    if (!isFirstRun && initialState) {
      return {
        stepIndex: WIZARD_STEPS.indexOf('review'),
        weekdayIndex: 0,
        draft: createDraftFromState(initialState),
      };
    }

    const saved = loadSavedDraft();
    if (saved) return saved;

    return {
      stepIndex: 0,
      weekdayIndex: 0,
      draft: createEmptyDraft(),
    };
  }, [isFirstRun, initialState]);

  const initialDraftSnapshotRef = useRef(JSON.stringify(initialSetup.draft));
  const [stepIndex, setStepIndex] = useState(initialSetup.stepIndex);
  const [weekdayIndex, setWeekdayIndex] = useState(initialSetup.weekdayIndex);
  const [draft, setDraft] = useState(initialSetup.draft);
  const [backupError, setBackupError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [isPlanting, setIsPlanting] = useState(false);
  const [plantingStage, setPlantingStage] = useState(1);

  const dialogRef = useRef(null);
  const backupInputRef = useRef(null);

  const stepId = WIZARD_STEPS[stepIndex];
  const validation = validateStep(stepId, draft);
  const hasUnsavedChanges =
    !isFirstRun && JSON.stringify(draft) !== initialDraftSnapshotRef.current;

  const recordCountBySubject = useMemo(() => {
    const counts = {};
    for (const r of initialState?.records ?? []) {
      counts[r.subjectId] = (counts[r.subjectId] ?? 0) + 1;
    }
    return counts;
  }, [initialState]);

  // Persist first-run draft in localStorage
  useEffect(() => {
    if (!isFirstRun || isPlanting) return;
    try {
      window.localStorage.setItem(
        SETUP_DRAFT_KEY,
        JSON.stringify({ stepIndex, weekdayIndex, draft })
      );
    } catch {
      // Ignore storage errors
    }
  }, [isFirstRun, isPlanting, stepIndex, weekdayIndex, draft]);

  // Focus management & Tab focus trap inside modal
  useEffect(() => {
    const container = dialogRef.current;
    if (!container) return;

    const firstInput = container.querySelector(
      'input:not([type="file"]):not(.sr-only), select, button:not([disabled])'
    );
    if (firstInput && typeof firstInput.focus === 'function') {
      firstInput.focus();
    } else {
      container.focus();
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isFirstRun) {
          e.preventDefault();
          e.stopPropagation();
        } else {
          e.preventDefault();
          if (hasUnsavedChanges) {
            setConfirmDiscard(true);
          } else {
            onCancel?.();
          }
        }
        return;
      }

      if (e.key !== 'Tab') return;
      const focusables = Array.from(
        container.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]):not(.sr-only), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [stepIndex, isFirstRun, hasUnsavedChanges, onCancel, confirmDiscard]);

  const handleFinish = () => {
    const finalValidation = validateStep('review', draft);
    if (!finalValidation.ok) return;

    const nextState = buildStateFromDraft(draft, isFirstRun ? null : initialState, new Date());
    clearSavedDraft();

    if (!isFirstRun) {
      onComplete(nextState);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setIsPlanting(true);

    if (prefersReducedMotion) {
      setPlantingStage(4);
      setTimeout(() => {
        onComplete(nextState);
      }, 350);
      return;
    }

    setPlantingStage(1);
    setTimeout(() => setPlantingStage(2), 380);
    setTimeout(() => setPlantingStage(3), 820);
    setTimeout(() => setPlantingStage(4), 1260);
    setTimeout(() => {
      onComplete(nextState);
    }, 1800);
  };

  const handleNext = () => {
    if (!validation.ok) return;
    if (stepId === 'review') {
      handleFinish();
      return;
    }
    setStepIndex((prev) => Math.min(WIZARD_STEPS.length - 1, prev + 1));
  };

  const handleBack = () => {
    if (stepIndex === 0) return;
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleDialogKeyDown = (e) => {
    if (e.key !== 'Enter') return;
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'button' || tag === 'select' || tag === 'textarea') return;
    if (e.target?.closest('form')) return;

    if (validation.ok) {
      e.preventDefault();
      handleNext();
    }
  };

  const handleBackupSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = validateBackup(parsed);
      if (!result.ok) {
        setBackupError(result.error || 'That backup file is invalid.');
        return;
      }

      const restored = {
        ...result.data,
        settings: {
          ...result.data.settings,
          setupComplete: isSetupComplete(result.data) ? true : true,
        },
      };
      clearSavedDraft();
      setBackupError('');
      onImportBackup?.(restored);
    } catch {
      setBackupError('Could not read that file. Pick a valid JSON backup.');
    }
  };

  const handleAddSubject = (subject) => {
    setDraft((prev) => ({
      ...prev,
      subjects: [...prev.subjects, subject],
    }));
  };

  const handleDeleteSubject = (subjectId) => {
    setDraft((prev) => {
      const nextTimetable = {};
      for (const day of DAYS) {
        nextTimetable[day] = (prev.timetable[day] ?? []).filter(
          (slot) => slot.subjectId !== subjectId
        );
      }
      return {
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== subjectId),
        timetable: nextTimetable,
      };
    });
  };

  const handleAddSlot = (day, newSlot) => {
    setDraft((prev) => {
      const updated = [...(prev.timetable[day] ?? []), newSlot].sort((a, b) => {
        const cmp = a.start.localeCompare(b.start);
        return cmp !== 0 ? cmp : a.end.localeCompare(b.end);
      });
      return {
        ...prev,
        timetable: {
          ...prev.timetable,
          [day]: updated,
        },
      };
    });
  };

  const handleDeleteSlot = (day, slotId) => {
    setDraft((prev) => ({
      ...prev,
      timetable: {
        ...prev.timetable,
        [day]: (prev.timetable[day] ?? []).filter((slot) => slot.id !== slotId),
      },
    }));
  };

  const handleNoClassesToday = () => {
    const day = DAYS[weekdayIndex];
    const nextDraft = {
      ...draft,
      timetable: {
        ...draft.timetable,
        [day]: [],
      },
    };
    setDraft(nextDraft);

    if (weekdayIndex < DAYS.length - 1) {
      setWeekdayIndex((prev) => prev + 1);
    } else if (validateStep('timetable', nextDraft).ok) {
      setStepIndex(WIZARD_STEPS.indexOf('attendance'));
    }
  };

  const handleAddHoliday = (holiday) => {
    setDraft((prev) => ({
      ...prev,
      holidays: [...prev.holidays, { ...holiday, id: holiday.id || createId() }],
    }));
  };

  const handleDeleteHoliday = (id) => {
    setDraft((prev) => ({
      ...prev,
      holidays: prev.holidays.filter((h) => h.id !== id),
    }));
  };

  if (isPlanting) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-cream px-4 text-center"
      >
        <Plant stage={plantingStage} size={136} />
        <h2 className="font-display mt-6 text-display-sm font-extrabold text-ink">
          Planting your garden...
        </h2>
      </div>
    );
  }

  const totalWeeklyClasses = DAYS.reduce(
    (sum, day) => sum + (draft.timetable?.[day]?.length ?? 0),
    0
  );
  const progressPct = Math.round(((stepIndex + 1) / WIZARD_STEPS.length) * 100);
  const currentDay = DAYS[weekdayIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-cream/70 backdrop-blur-md sm:items-center sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wizard-step-title"
        tabIndex={-1}
        onKeyDown={handleDialogKeyDown}
        className="flex h-[90dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[24px] border border-border bg-surface shadow-[0_8px_24px_rgba(18,38,27,0.08)] sm:h-auto sm:max-h-[90dvh] sm:rounded-[24px]"
      >
        {/* Top thin progress bar */}
        <div className="h-1 w-full bg-cream">
          <div
            className="h-full bg-forest transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Wizard Header */}
        <div className="flex items-center justify-between gap-3 px-4 pt-4">
          <div className="flex items-center gap-3">
            <Plant stage={getPlantStageForStep(stepIndex)} size={72} className="shrink-0" />
            <span className="text-xs font-extrabold tracking-wider text-muted uppercase">
              Step {stepIndex + 1} of {WIZARD_STEPS.length}
            </span>
          </div>

          {!isFirstRun && (
            <button
              type="button"
              onClick={() => {
                if (hasUnsavedChanges) {
                  setConfirmDiscard(true);
                } else {
                  onCancel?.();
                }
              }}
              aria-label="Close editor"
              className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-muted hover:bg-cream hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Unsaved changes confirm bar in edit mode */}
        {confirmDiscard && (
          <div className="mx-4 mt-3 space-y-3 rounded-[16px] border border-border bg-cream p-4">
            <p className="text-sm font-semibold text-ink">Discard unsaved changes?</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="primary" onClick={() => onCancel?.()}>
                Discard
              </Button>
              <Button variant="secondary" onClick={() => setConfirmDiscard(false)}>
                Keep editing
              </Button>
            </div>
          </div>
        )}

        {/* Main Step Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <h2
            id="wizard-step-title"
            className="font-display text-display-sm font-extrabold text-ink"
          >
            {STEP_HEADINGS[stepId]}
          </h2>

          <div className="mt-6 space-y-4">
            {stepId === 'welcome' && (
              <div className="space-y-6">
                <div>
                  <label htmlFor="wizard-user-name" className="block text-sm font-semibold text-ink">
                    What should we call you?
                  </label>
                  <input
                    id="wizard-user-name"
                    type="text"
                    placeholder="First name (optional)"
                    value={draft.userName}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, userName: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleBackupSelect}
                    className="sr-only"
                    aria-label="Import backup file"
                  />
                  <Button
                    variant="ghost"
                    onClick={() => backupInputRef.current?.click()}
                    className="px-0"
                  >
                    I already have a backup
                  </Button>
                  {backupError && (
                    <p
                      role="alert"
                      className="mt-2 rounded-[16px] border border-border bg-cream px-4 py-2 text-sm font-semibold text-ink"
                    >
                      {backupError}
                    </p>
                  )}
                </div>
              </div>
            )}

            {stepId === 'semester' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="wizard-sem-start" className="block text-sm font-semibold text-ink">
                    Start date
                  </label>
                  <input
                    id="wizard-sem-start"
                    type="date"
                    value={draft.semesterStart}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, semesterStart: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="wizard-sem-end" className="block text-sm font-semibold text-ink">
                    End date
                  </label>
                  <input
                    id="wizard-sem-end"
                    type="date"
                    min={draft.semesterStart || undefined}
                    value={draft.semesterEnd}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, semesterEnd: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>

                {(validation.errors.semesterStart || validation.errors.semesterEnd) &&
                  (draft.semesterStart || draft.semesterEnd) && (
                    <p
                      role="alert"
                      className="rounded-[16px] border border-border bg-cream px-4 py-2 text-sm font-semibold text-ink"
                    >
                      {validation.errors.semesterEnd || validation.errors.semesterStart}
                    </p>
                  )}
              </div>
            )}

            {stepId === 'subjects' && (
              <SubjectsTab
                variant="wizard"
                subjects={draft.subjects}
                recordCountBySubject={isFirstRun ? {} : recordCountBySubject}
                onAddSubject={handleAddSubject}
                onDeleteSubject={handleDeleteSubject}
              />
            )}

            {stepId === 'timetable' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-base font-extrabold text-ink">
                    What&apos;s on {FULL_DAY_NAMES[currentDay]}?
                  </p>
                  <span className="text-xs font-semibold text-muted">
                    {totalWeeklyClasses}{' '}
                    {totalWeeklyClasses === 1 ? 'class' : 'classes'} this week
                  </span>
                </div>

                <TimetableTab
                  compact
                  subjects={draft.subjects}
                  timetable={draft.timetable}
                  selectedDay={currentDay}
                  onSelectDay={(day) => setWeekdayIndex(DAYS.indexOf(day))}
                  onAddSlot={handleAddSlot}
                  onDeleteSlot={handleDeleteSlot}
                  onNoClassesToday={handleNoClassesToday}
                />

                {!validation.ok && (
                  <p className="text-xs font-semibold text-muted">
                    {validation.errors.timetable}
                  </p>
                )}
              </div>
            )}

            {stepId === 'attendance' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4 rounded-[16px] border border-border bg-cream p-4">
                  <button
                    type="button"
                    aria-label="Decrease minimum attendance"
                    disabled={draft.target <= 50}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        target: Math.max(50, Number(prev.target) - 1),
                      }))
                    }
                    className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full border border-border bg-surface text-ink disabled:opacity-40"
                  >
                    <Minus className="h-5 w-5" />
                  </button>

                  <span className="font-display text-display-md font-extrabold text-ink">
                    {draft.target}%
                  </span>

                  <button
                    type="button"
                    aria-label="Increase minimum attendance"
                    disabled={draft.target >= 95}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        target: Math.min(95, Number(prev.target) + 1),
                      }))
                    }
                    className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full border border-border bg-surface text-ink disabled:opacity-40"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>

                <div>
                  <label htmlFor="wizard-attendance-slider" className="sr-only">
                    Minimum attendance percentage
                  </label>
                  <input
                    id="wizard-attendance-slider"
                    type="range"
                    min="50"
                    max="95"
                    step="1"
                    value={draft.target}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, target: Number(e.target.value) }))
                    }
                    className="h-2 w-full cursor-pointer accent-forest"
                  />
                  <div className="mt-2 flex justify-between text-xs font-semibold text-muted">
                    <span>50%</span>
                    <span>75%</span>
                    <span>95%</span>
                  </div>
                </div>
              </div>
            )}

            {stepId === 'catchup' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, hasPriorClasses: false }))
                    }
                    className={`min-h-[48px] rounded-[16px] border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                      !draft.hasPriorClasses
                        ? 'border-forest bg-forest text-cream'
                        : 'border-border bg-surface text-ink hover:bg-cream'
                    }`}
                  >
                    No, I&apos;m starting fresh
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, hasPriorClasses: true }))
                    }
                    className={`min-h-[48px] rounded-[16px] border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                      draft.hasPriorClasses
                        ? 'border-forest bg-forest text-cream'
                        : 'border-border bg-surface text-ink hover:bg-cream'
                    }`}
                  >
                    Yes, catch me up
                  </button>
                </div>

                {draft.hasPriorClasses && (
                  <ul className="space-y-3 pt-2">
                    {draft.subjects.map((subject) => {
                      const err = validation.errors[subject.id];

                      return (
                        <li
                          key={subject.id}
                          className="space-y-3 rounded-[16px] border border-border bg-cream p-4"
                        >
                          <p className="text-base font-semibold text-ink">{subject.name}</p>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor={`catchup-held-${subject.id}`}
                                className="block text-xs font-semibold text-muted"
                              >
                                How many classes have been held so far?
                              </label>
                              <input
                                id={`catchup-held-${subject.id}`}
                                type="number"
                                min="0"
                                step="1"
                                inputMode="numeric"
                                value={subject.startingHeld}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraft((prev) => ({
                                    ...prev,
                                    subjects: prev.subjects.map((s) =>
                                      s.id === subject.id ? { ...s, startingHeld: val } : s
                                    ),
                                  }));
                                }}
                                className={inputClass}
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`catchup-attended-${subject.id}`}
                                className="block text-xs font-semibold text-muted"
                              >
                                How many have you attended?
                              </label>
                              <input
                                id={`catchup-attended-${subject.id}`}
                                type="number"
                                min="0"
                                step="1"
                                inputMode="numeric"
                                value={subject.startingAttended}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraft((prev) => ({
                                    ...prev,
                                    subjects: prev.subjects.map((s) =>
                                      s.id === subject.id ? { ...s, startingAttended: val } : s
                                    ),
                                  }));
                                }}
                                className={inputClass}
                              />
                            </div>
                          </div>

                          {err && (
                            <p role="alert" className="text-xs font-semibold text-ink">
                              {err}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {stepId === 'holidays' && (
              <HolidaysTab
                compact
                holidays={draft.holidays}
                onAddHoliday={handleAddHoliday}
                onDeleteHoliday={handleDeleteHoliday}
              />
            )}

            {stepId === 'review' && (
              <ul className="divide-y divide-border rounded-[16px] border border-border bg-cream/60 px-4">
                {draft.userName.trim() && (
                  <li>
                    <Row>
                      <div>
                        <p className="text-xs font-semibold text-muted">Name</p>
                        <p className="text-sm font-semibold text-ink">{draft.userName.trim()}</p>
                      </div>
                      <Button
                        variant="ghost"
                        onClick={() => setStepIndex(WIZARD_STEPS.indexOf('welcome'))}
                      >
                        Edit
                      </Button>
                    </Row>
                  </li>
                )}

                <li>
                  <Row>
                    <div>
                      <p className="text-xs font-semibold text-muted">Semester dates</p>
                      <p className="text-sm font-semibold text-ink">
                        {draft.semesterStart} to {draft.semesterEnd}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => setStepIndex(WIZARD_STEPS.indexOf('semester'))}
                    >
                      Edit
                    </Button>
                  </Row>
                </li>

                <li>
                  <Row>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-muted">
                        Subjects ({draft.subjects.length})
                      </p>
                      <p className="truncate text-sm font-semibold text-ink">
                        {draft.subjects.map((s) => s.name).join(', ')}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => setStepIndex(WIZARD_STEPS.indexOf('subjects'))}
                    >
                      Edit
                    </Button>
                  </Row>
                </li>

                <li>
                  <Row>
                    <div>
                      <p className="text-xs font-semibold text-muted">Weekly classes</p>
                      <p className="text-sm font-semibold text-ink">
                        {totalWeeklyClasses}{' '}
                        {totalWeeklyClasses === 1 ? 'class' : 'classes'} per week
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => setStepIndex(WIZARD_STEPS.indexOf('timetable'))}
                    >
                      Edit
                    </Button>
                  </Row>
                </li>

                <li>
                  <Row>
                    <div>
                      <p className="text-xs font-semibold text-muted">Minimum attendance</p>
                      <p className="text-sm font-semibold text-ink">{draft.target}%</p>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => setStepIndex(WIZARD_STEPS.indexOf('attendance'))}
                    >
                      Edit
                    </Button>
                  </Row>
                </li>

                <li>
                  <Row>
                    <div>
                      <p className="text-xs font-semibold text-muted">Starting counts</p>
                      <p className="text-sm font-semibold text-ink">
                        {draft.hasPriorClasses ? 'Caught up from earlier classes' : 'Starting fresh'}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => setStepIndex(WIZARD_STEPS.indexOf('catchup'))}
                    >
                      Edit
                    </Button>
                  </Row>
                </li>

                <li>
                  <Row>
                    <div>
                      <p className="text-xs font-semibold text-muted">Days off</p>
                      <p className="text-sm font-semibold text-ink">
                        {draft.holidays.length === 0
                          ? 'None scheduled'
                          : `${draft.holidays.length} ${
                              draft.holidays.length === 1 ? 'break' : 'breaks'
                            } added`}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => setStepIndex(WIZARD_STEPS.indexOf('holidays'))}
                    >
                      Edit
                    </Button>
                  </Row>
                </li>
              </ul>
            )}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-4">
          {stepIndex > 0 ? (
            <Button variant="ghost" onClick={handleBack}>
              Back
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            {stepId === 'holidays' && (
              <Button variant="secondary" onClick={handleNext}>
                Skip for now
              </Button>
            )}

            <Button
              variant="primary"
              disabled={!validation.ok}
              onClick={handleNext}
            >
              {stepId === 'review'
                ? isFirstRun
                  ? 'Looks good'
                  : 'Save changes'
                : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
