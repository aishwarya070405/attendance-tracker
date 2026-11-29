import { describe, expect, it } from 'vitest';
import { getAllPlans, getRemainingInstances, getSubjectPlan, whatIfSkip } from './planner';

const timetable = {
  Mon: [
    { id: 'mon-1', subjectId: 'sub-1', start: '09:00', end: '10:00' },
    { id: 'mon-2', subjectId: 'sub-1', start: '14:00', end: '15:00' },
  ],
  Tue: [{ id: 'tue-1', subjectId: 'sub-2', start: '10:00', end: '11:00' }],
  Wed: [{ id: 'wed-1', subjectId: 'sub-1', start: '09:00', end: '10:00' }],
  Thu: [{ id: 'thu-1', subjectId: 'sub-2', start: '11:00', end: '12:00' }],
  Fri: [{ id: 'fri-1', subjectId: 'sub-1', start: '10:00', end: '11:00' }],
  Sat: [{ id: 'sat-1', subjectId: 'sub-2', start: '10:00', end: '11:00' }],
};

function makeState(overrides = {}) {
  return {
    subjects: [
      { id: 'sub-1', name: 'DBMS', startingAttended: 10, startingHeld: 12 },
      { id: 'sub-2', name: 'OS', startingAttended: 8, startingHeld: 10 },
    ],
    semester: {
      start: '2026-11-23', // Monday
      end: '2026-11-30', // Monday next week
      trackingStart: '2026-11-23',
    },
    timetable,
    holidays: [],
    records: [],
    settings: { target: 75 },
    ...overrides,
  };
}

describe('planner utilities', () => {
  it('skips Sundays and holidays when collecting remaining instances', () => {
    // Friday, 2026-11-27 at 08:00 -> Fri(27), Sat(28), Sun(29 skipped), Mon(30)
    const now = new Date(2026, 10, 27, 8, 0, 0);
    const state = makeState({
      holidays: [{ id: 'h1', start: '2026-11-28', end: '2026-11-28', label: 'Saturday off' }],
    });

    const remaining = getRemainingInstances(state, now);

    // sub-1: Fri 27 (1) + Mon 30 (2) = 3; Sat 28 is holiday, Sun 29 is Sunday
    expect(remaining['sub-1'].map((c) => `${c.date}:${c.slotId}`)).toEqual([
      '2026-11-27:fri-1',
      '2026-11-30:mon-1',
      '2026-11-30:mon-2',
    ]);
    // sub-2: Sat 28 skipped as holiday, Sun 29 skipped, Mon 30 has no sub-2
    expect(remaining['sub-2']).toEqual([]);
  });

  it('excludes a class that has ended today and includes a later class today', () => {
    // Monday, 2026-11-23 at 10:00 -> mon-1 (09:00-10:00) ended, mon-2 (14:00-15:00) remaining
    const now = new Date(2026, 10, 23, 10, 0, 0);
    const state = makeState({
      semester: {
        start: '2026-11-23',
        end: '2026-11-23',
        trackingStart: '2026-11-23',
      },
    });

    const remaining = getRemainingInstances(state, now);

    expect(remaining['sub-1']).toEqual([
      {
        date: '2026-11-23',
        slotId: 'mon-2',
        subjectId: 'sub-1',
        start: '14:00',
        end: '15:00',
      },
    ]);
  });

  it('includes semester.end and counts nothing after it', () => {
    // Monday, 2026-11-23 at 08:00, semester ends Wed 2026-11-25
    const now = new Date(2026, 10, 23, 8, 0, 0);
    const state = makeState({
      semester: {
        start: '2026-11-23',
        end: '2026-11-25',
        trackingStart: '2026-11-23',
      },
    });

    const remaining = getRemainingInstances(state, now);

    // sub-1: Mon(2) + Wed(1) = 3 (Fri 27 excluded)
    expect(remaining['sub-1'].map((c) => c.date)).toEqual([
      '2026-11-23',
      '2026-11-23',
      '2026-11-25',
    ]);
    expect(remaining['sub-2'].map((c) => c.date)).toEqual(['2026-11-24']);

    // Day after semester.end -> nothing remaining
    const afterEnd = new Date(2026, 10, 26, 9, 0, 0);
    const emptyRemaining = getRemainingInstances(state, afterEnd);
    expect(emptyRemaining['sub-1']).toEqual([]);
    expect(emptyRemaining['sub-2']).toEqual([]);
  });

  it('computes mustAttend and canSkip accurately (A=20, H=26, R=14, target=75)', () => {
    const subject = {
      id: 'sub-1',
      name: 'Algorithms',
      startingAttended: 20,
      startingHeld: 26,
    };

    const plan = getSubjectPlan(subject, [], 14, 75);

    expect(plan).toMatchObject({
      attended: 20,
      held: 26,
      remaining: 14,
      total: 40,
      needed: 30,
      mustAttend: 10,
      canSkip: 4,
      feasible: true,
    });
  });

  it('marks an infeasible plan with feasible = false and accurate maxPossiblePercent', () => {
    const subject = {
      id: 'sub-1',
      name: 'Compilers',
      startingAttended: 10,
      startingHeld: 20,
    };

    // total = 25, needed = ceil(18.75) = 19, mustAttend = 9 > R (5), max = 15/25 = 60%
    const plan = getSubjectPlan(subject, [], 5, 75);

    expect(plan.feasible).toBe(false);
    expect(plan.mustAttend).toBe(9);
    expect(plan.canSkip).toBe(0);
    expect(plan.maxPossiblePercent).toBe(60);
  });

  it('handles R = 0 and total = 0 without crashing', () => {
    const emptySubject = {
      id: 'sub-empty',
      name: 'Lab',
      startingAttended: 0,
      startingHeld: 0,
    };

    const zeroAll = getSubjectPlan(emptySubject, [], 0, 75);
    expect(zeroAll).toMatchObject({
      attended: 0,
      held: 0,
      remaining: 0,
      total: 0,
      needed: 0,
      mustAttend: 0,
      canSkip: 0,
      feasible: true,
      maxPossiblePercent: null,
    });

    const finished = getSubjectPlan(
      { id: 's1', name: 'Math', startingAttended: 18, startingHeld: 20 },
      [],
      0,
      75
    );
    expect(finished.remaining).toBe(0);
    expect(finished.feasible).toBe(true);
    expect(finished.canSkip).toBe(0);
    expect(finished.maxPossiblePercent).toBe(90);
  });

  it('simulates skipping a day in whatIfSkip and flags at risk when spare goes negative', () => {
    // Monday, 2026-11-30 at 08:00 -> only 2026-11-30 left (2 classes for sub-1)
    // sub-1 has A=10, H=13 (1 absent already recorded or baseline), R=2, total=15
    // needed = ceil(75 * 15 / 100) = 12, mustAttend = 2, canSkip = 0 -> skipping 2 puts spareAfter = -2 (at risk!)
    const now = new Date(2026, 10, 30, 8, 0, 0);
    const state = makeState({
      subjects: [
        { id: 'sub-1', name: 'DBMS', startingAttended: 10, startingHeld: 13 },
        { id: 'sub-2', name: 'OS', startingAttended: 18, startingHeld: 20 },
      ],
      timetable: {
        Mon: [
          { id: 'mon-1', subjectId: 'sub-1', start: '09:00', end: '10:00' },
          { id: 'mon-2', subjectId: 'sub-1', start: '14:00', end: '15:00' },
          { id: 'mon-3', subjectId: 'sub-2', start: '16:00', end: '17:00' },
        ],
        Tue: [],
        Wed: [],
        Thu: [],
        Fri: [],
        Sat: [],
      },
      semester: {
        start: '2026-11-30',
        end: '2026-11-30',
        trackingStart: '2026-11-30',
      },
    });

    const result = whatIfSkip(state, now, '2026-11-30');

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      subjectId: 'sub-1',
      skippedCount: 2,
      spareAfter: -2,
      atRisk: true,
      status: 'at risk',
    });
    expect(result[1]).toMatchObject({
      subjectId: 'sub-2',
      skippedCount: 1,
      spareAfter: 0,
      atRisk: false,
      status: 'safe',
    });

    // Also verify getAllPlans returns pendingUnmarked
    const allPlans = getAllPlans(state, now);
    expect(allPlans.pendingUnmarked).toBe(0);
    expect(allPlans.overall.remaining).toBe(3);
  });
});
