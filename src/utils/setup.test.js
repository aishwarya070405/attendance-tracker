import { describe, expect, it } from 'vitest';
import {
  buildStateFromDraft,
  createDraftFromState,
  createEmptyDraft,
  isSetupComplete,
  validateStep,
} from './setup';

const completeExistingState = {
  subjects: [
    { id: 'sub-1', name: 'Algorithms', startingAttended: 4, startingHeld: 5 },
    { id: 'sub-2', name: 'Networks', startingAttended: 0, startingHeld: 0 },
  ],
  semester: {
    start: '2026-08-01',
    end: '2026-12-20',
    trackingStart: '2026-09-01',
  },
  timetable: {
    Mon: [{ id: 'slot-1', subjectId: 'sub-1', start: '09:00', end: '10:00' }],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
  },
  holidays: [],
  records: [{ date: '2026-09-07', slotId: 'slot-1', subjectId: 'sub-1', status: 'present' }],
  settings: {
    target: 75,
  },
};

describe('setup utilities', () => {
  it('applies migration rule for legacy saved data', () => {
    // Missing setupComplete, but has >=1 subject, semester dates, and >=1 slot -> complete
    expect(isSetupComplete(completeExistingState)).toBe(true);

    // Empty state -> not complete
    expect(
      isSetupComplete({
        subjects: [],
        semester: { start: '', end: '', trackingStart: '' },
        timetable: { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [] },
        settings: { target: 75 },
      })
    ).toBe(false);

    // Explicitly false -> not complete
    expect(
      isSetupComplete({
        ...completeExistingState,
        settings: { target: 75, setupComplete: false },
      })
    ).toBe(false);
  });

  it('validates every wizard step for valid and invalid inputs', () => {
    const empty = createEmptyDraft();

    // Welcome is always valid
    expect(validateStep('welcome', empty).ok).toBe(true);

    // Semester
    expect(validateStep('semester', empty).ok).toBe(false);
    expect(
      validateStep('semester', { ...empty, semesterStart: '2026-12-01', semesterEnd: '2026-11-01' })
        .ok
    ).toBe(false);
    expect(
      validateStep('semester', { ...empty, semesterStart: '2026-08-01', semesterEnd: '2026-12-20' })
        .ok
    ).toBe(true);

    // Subjects
    expect(validateStep('subjects', empty).ok).toBe(false);
    expect(
      validateStep('subjects', {
        ...empty,
        subjects: [
          { id: '1', name: 'DBMS', startingAttended: 0, startingHeld: 0 },
          { id: '2', name: 'dbms', startingAttended: 0, startingHeld: 0 },
        ],
      }).ok
    ).toBe(false);
    expect(
      validateStep('subjects', {
        ...empty,
        subjects: [{ id: '1', name: 'DBMS', startingAttended: 0, startingHeld: 0 }],
      }).ok
    ).toBe(true);

    // Timetable: empty week fails, single day with >=1 class & empty other days passes
    expect(validateStep('timetable', empty).ok).toBe(false);
    expect(
      validateStep('timetable', {
        ...empty,
        subjects: [{ id: 's1', name: 'DBMS', startingAttended: 0, startingHeld: 0 }],
        timetable: {
          ...empty.timetable,
          Mon: [{ id: 'slot-1', subjectId: 's1', start: '09:00', end: '10:00' }],
        },
      }).ok
    ).toBe(true);
    expect(
      validateStep('timetable', {
        ...empty,
        subjects: [{ id: 's1', name: 'DBMS', startingAttended: 0, startingHeld: 0 }],
        timetable: {
          ...empty.timetable,
          Mon: [{ id: 'slot-1', subjectId: 's1', start: '11:00', end: '10:00' }],
        },
      }).ok
    ).toBe(false);

    // Attendance minimum
    expect(validateStep('attendance', { ...empty, target: 45 }).ok).toBe(false);
    expect(validateStep('attendance', { ...empty, target: 96 }).ok).toBe(false);
    expect(validateStep('attendance', { ...empty, target: 80 }).ok).toBe(true);

    // Catchup
    expect(validateStep('catchup', { ...empty, hasPriorClasses: false }).ok).toBe(true);
    expect(
      validateStep('catchup', {
        ...empty,
        hasPriorClasses: true,
        subjects: [{ id: 's1', name: 'DBMS', startingAttended: 10, startingHeld: 8 }],
      }).ok
    ).toBe(false);
    expect(
      validateStep('catchup', {
        ...empty,
        hasPriorClasses: true,
        subjects: [{ id: 's1', name: 'DBMS', startingAttended: 6, startingHeld: 8 }],
      }).ok
    ).toBe(true);

    // Holidays
    expect(validateStep('holidays', empty).ok).toBe(true);
    expect(
      validateStep('holidays', {
        ...empty,
        holidays: [{ id: 'h1', start: '2026-11-10', end: '2026-11-08', label: 'Bad' }],
      }).ok
    ).toBe(false);
    expect(
      validateStep('holidays', {
        ...empty,
        holidays: [{ id: 'h1', start: '2026-11-10', end: '2026-11-12', label: 'Break' }],
      }).ok
    ).toBe(true);
  });

  it('keeps existing records and subject ids when building state in edit mode', () => {
    const draft = createDraftFromState(completeExistingState);
    draft.subjects[0].name = 'Advanced Algorithms';
    draft.subjects.push({ id: 'sub-3', name: 'OS', startingAttended: 0, startingHeld: 0 });
    draft.semesterEnd = '2026-12-25';

    const today = new Date(2026, 11, 16, 0, 30, 0);
    const updated = buildStateFromDraft(draft, completeExistingState, today);

    expect(updated.subjects.map((s) => s.id)).toEqual(['sub-1', 'sub-2', 'sub-3']);
    expect(updated.subjects[0].name).toBe('Advanced Algorithms');
    expect(updated.records).toEqual(completeExistingState.records);
    expect(updated.semester.trackingStart).toBe('2026-09-01');
    expect(updated.semester.end).toBe('2026-12-25');
    expect(updated.settings.setupComplete).toBe(true);
  });

  it('sets local trackingStart to today on first-run without UTC drift', () => {
    // 00:15 AM IST (UTC would be previous date)
    const earlyMorning = new Date(2026, 11, 16, 0, 15, 0);
    const draft = {
      ...createEmptyDraft(),
      userName: 'Aishwarya',
      semesterStart: '2026-08-01',
      semesterEnd: '2026-12-25',
      subjects: [{ id: 'sub-1', name: 'DBMS', startingAttended: 0, startingHeld: 0 }],
      timetable: {
        Mon: [{ id: 'slot-1', subjectId: 'sub-1', start: '09:00', end: '10:00' }],
        Tue: [],
        Wed: [],
        Thu: [],
        Fri: [],
        Sat: [],
      },
      target: 80,
      hasPriorClasses: false,
      holidays: [],
    };

    const built = buildStateFromDraft(draft, null, earlyMorning);

    expect(built.semester.trackingStart).toBe('2026-12-16');
    expect(built.settings).toEqual({
      target: 80,
      setupComplete: true,
      userName: 'Aishwarya',
    });
  });
});
