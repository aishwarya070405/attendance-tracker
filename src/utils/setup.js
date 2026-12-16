import { DAYS, DEFAULT_APP_STATE, createId } from '../constants/defaults';
import { formatLocalDate, parseLocalDate } from './classes';

export const WIZARD_STEPS = [
  'welcome',
  'semester',
  'subjects',
  'timetable',
  'attendance',
  'catchup',
  'holidays',
  'review',
];

function countTimetableSlots(timetable) {
  if (!timetable || typeof timetable !== 'object') return 0;
  return DAYS.reduce((sum, day) => {
    const slots = timetable[day];
    return sum + (Array.isArray(slots) ? slots.length : 0);
  }, 0);
}

/**
 * Determines whether setup is complete.
 * Migration rule: if settings.setupComplete is missing (undefined), treat setup as
 * complete when there is at least 1 subject, semester start+end dates, and >= 1 slot.
 */
export function isSetupComplete(state) {
  if (!state || typeof state !== 'object') return false;

  const flag = state.settings?.setupComplete;
  if (flag === true) return true;
  if (flag === false) return false;

  const hasSubjects = Array.isArray(state.subjects) && state.subjects.length >= 1;
  const hasSemester = Boolean(state.semester?.start && state.semester?.end);
  const hasSlots = countTimetableSlots(state.timetable) >= 1;

  return hasSubjects && hasSemester && hasSlots;
}

export function createEmptyDraft() {
  return {
    userName: '',
    semesterStart: '',
    semesterEnd: '',
    subjects: [],
    timetable: {
      Mon: [],
      Tue: [],
      Wed: [],
      Thu: [],
      Fri: [],
      Sat: [],
    },
    target: 75,
    hasPriorClasses: false,
    holidays: [],
  };
}

export function createDraftFromState(state) {
  const safeState = state ?? DEFAULT_APP_STATE;
  const subjects = (safeState.subjects ?? []).map((subject) => ({
    id: subject.id,
    name: subject.name ?? '',
    startingAttended: subject.startingAttended ?? 0,
    startingHeld: subject.startingHeld ?? 0,
  }));

  const hasPriorClasses = subjects.some(
    (s) => Number(s.startingHeld) > 0 || Number(s.startingAttended) > 0
  );

  const timetable = {};
  for (const day of DAYS) {
    timetable[day] = [...(safeState.timetable?.[day] ?? [])].map((slot) => ({ ...slot }));
  }

  const holidays = (safeState.holidays ?? []).map((entry) => {
    if (typeof entry === 'string') {
      return { id: createId(), start: entry, end: entry, label: 'Day off' };
    }
    return {
      id: entry.id || createId(),
      start: entry.start,
      end: entry.end || entry.start,
      label: entry.label || 'Day off',
    };
  });

  return {
    userName: safeState.settings?.userName ?? '',
    semesterStart: safeState.semester?.start ?? '',
    semesterEnd: safeState.semester?.end ?? '',
    subjects,
    timetable,
    target: safeState.settings?.target ?? 75,
    hasPriorClasses,
    holidays,
  };
}

export function validateStep(stepId, draft) {
  const safeDraft = draft ?? createEmptyDraft();
  const errors = {};

  switch (stepId) {
    case 'welcome':
      return { ok: true, errors };

    case 'semester': {
      const start = safeDraft.semesterStart;
      const end = safeDraft.semesterEnd;
      if (!start) {
        errors.semesterStart = 'Pick a start date.';
      } else if (!parseLocalDate(start)) {
        errors.semesterStart = 'Enter a valid start date.';
      }
      if (!end) {
        errors.semesterEnd = 'Pick an end date.';
      } else if (!parseLocalDate(end)) {
        errors.semesterEnd = 'Enter a valid end date.';
      }
      if (start && end && parseLocalDate(start) && parseLocalDate(end) && end <= start) {
        errors.semesterEnd = 'End date must be after the start date.';
      }
      return { ok: Object.keys(errors).length === 0, errors };
    }

    case 'subjects': {
      const subjects = safeDraft.subjects ?? [];
      if (subjects.length === 0) {
        errors.subjects = 'Add at least one subject to continue.';
        return { ok: false, errors };
      }

      const seen = new Set();
      for (const subject of subjects) {
        const trimmed = String(subject?.name ?? '').trim();
        if (!trimmed) {
          errors.subjects = 'Every subject needs a name.';
          return { ok: false, errors };
        }
        const key = trimmed.toLowerCase();
        if (seen.has(key)) {
          errors.subjects = `"${trimmed}" is already in your list.`;
          return { ok: false, errors };
        }
        seen.add(key);
      }

      return { ok: true, errors };
    }

    case 'timetable': {
      const totalSlots = countTimetableSlots(safeDraft.timetable);
      if (totalSlots === 0) {
        errors.timetable = 'Add at least one class during the week.';
        return { ok: false, errors };
      }

      const subjectIds = new Set((safeDraft.subjects ?? []).map((s) => s.id));
      for (const day of DAYS) {
        const slots = safeDraft.timetable?.[day] ?? [];
        for (const slot of slots) {
          if (subjectIds.size > 0 && !subjectIds.has(slot.subjectId)) {
            errors.timetable = `One class on ${day} references a removed subject.`;
            return { ok: false, errors };
          }
          if (!slot.start || !slot.end || slot.end <= slot.start) {
            errors.timetable = `Every class on ${day} must end after it starts.`;
            return { ok: false, errors };
          }
        }
      }

      return { ok: true, errors };
    }

    case 'attendance': {
      const target = Number(safeDraft.target);
      if (!Number.isInteger(target) || target < 50 || target > 95) {
        errors.target = 'Choose a whole number between 50% and 95%.';
      }
      return { ok: Object.keys(errors).length === 0, errors };
    }

    case 'catchup': {
      if (!safeDraft.hasPriorClasses) {
        return { ok: true, errors };
      }

      for (const subject of safeDraft.subjects ?? []) {
        const heldRaw = subject.startingHeld;
        const attendedRaw = subject.startingAttended;
        const held = Number(heldRaw);
        const attended = Number(attendedRaw);

        if (
          heldRaw === '' ||
          attendedRaw === '' ||
          heldRaw === null ||
          attendedRaw === null ||
          !Number.isInteger(held) ||
          !Number.isInteger(attended)
        ) {
          errors[subject.id] = 'Enter whole numbers for both counts.';
          continue;
        }
        if (held < 0 || attended < 0) {
          errors[subject.id] = 'Counts cannot be negative.';
          continue;
        }
        if (attended > held) {
          errors[subject.id] = 'Attended classes cannot be more than held classes.';
        }
      }

      return { ok: Object.keys(errors).length === 0, errors };
    }

    case 'holidays': {
      for (const holiday of safeDraft.holidays ?? []) {
        if (!holiday.start || !parseLocalDate(holiday.start)) {
          errors.holidays = 'Every day off needs a valid start date.';
          break;
        }
        const end = holiday.end || holiday.start;
        if (!parseLocalDate(end) || end < holiday.start) {
          errors.holidays = 'End date cannot be before start date.';
          break;
        }
      }
      return { ok: Object.keys(errors).length === 0, errors };
    }

    case 'review': {
      for (const id of ['semester', 'subjects', 'timetable', 'attendance', 'catchup', 'holidays']) {
        const res = validateStep(id, safeDraft);
        if (!res.ok) {
          errors[id] = Object.values(res.errors)[0] || 'Please check this step.';
        }
      }
      return { ok: Object.keys(errors).length === 0, errors };
    }

    default:
      return { ok: true, errors };
  }
}

/**
 * Builds the full app state from a completed wizard draft.
 * In edit mode (when existingState already has data/ids), preserves existing subject ids,
 * existing attendance records, and existing trackingStart.
 */
export function buildStateFromDraft(draft, existingState = null, today = new Date()) {
  const safeDraft = draft ?? createEmptyDraft();
  const todayStr = formatLocalDate(today);
  const existingById = new Map((existingState?.subjects ?? []).map((s) => [s.id, s]));
  const isEditMode = Boolean(existingState && isSetupComplete(existingState));

  const subjects = (safeDraft.subjects ?? []).map((item) => {
    const existing = item.id ? existingById.get(item.id) : null;
    const id = existing ? existing.id : item.id || createId();

    const startingHeld = safeDraft.hasPriorClasses
      ? Math.max(0, Math.round(Number(item.startingHeld) || 0))
      : 0;
    const startingAttended = safeDraft.hasPriorClasses
      ? Math.min(startingHeld, Math.max(0, Math.round(Number(item.startingAttended) || 0)))
      : 0;

    return {
      id,
      name: String(item.name ?? '').trim(),
      startingAttended,
      startingHeld,
    };
  });

  const validSubjectIds = new Set(subjects.map((s) => s.id));
  const timetable = {};
  for (const day of DAYS) {
    const rawSlots = safeDraft.timetable?.[day] ?? [];
    timetable[day] = rawSlots
      .filter((slot) => validSubjectIds.has(slot.subjectId))
      .map((slot) => ({
        id: slot.id || createId(),
        subjectId: slot.subjectId,
        start: slot.start,
        end: slot.end,
      }))
      .sort((a, b) => {
        const startCmp = a.start.localeCompare(b.start);
        return startCmp !== 0 ? startCmp : a.end.localeCompare(b.end);
      });
  }

  const holidays = (safeDraft.holidays ?? []).map((h) => ({
    id: h.id || createId(),
    start: h.start,
    end: h.end || h.start,
    label: String(h.label ?? '').trim() || 'Day off',
  }));

  const trackingStart = isEditMode
    ? existingState?.semester?.trackingStart || todayStr
    : todayStr;

  return {
    subjects,
    semester: {
      start: safeDraft.semesterStart,
      end: safeDraft.semesterEnd,
      trackingStart,
    },
    timetable,
    holidays,
    records: existingState?.records ? [...existingState.records] : [],
    settings: {
      ...(existingState?.settings ?? {}),
      target: Math.min(99, Math.max(1, Math.round(Number(safeDraft.target) || 75))),
      setupComplete: true,
      userName: String(safeDraft.userName ?? '').trim(),
    },
  };
}
