import { describe, expect, it } from 'vitest';
import {
  expandHolidays,
  formatLocalDate,
  getClassInstances,
  getPendingClasses,
} from './classes';

const baseTimetable = {
  Mon: [
    { id: 'mon-1', subjectId: 'sub-1', start: '09:00', end: '10:00' },
    { id: 'mon-2', subjectId: 'sub-2', start: '14:00', end: '15:00' },
  ],
  Tue: [{ id: 'tue-1', subjectId: 'sub-1', start: '10:00', end: '11:00' }],
  Wed: [{ id: 'wed-1', subjectId: 'sub-2', start: '09:00', end: '10:00' }],
  Thu: [],
  Fri: [{ id: 'fri-1', subjectId: 'sub-1', start: '11:00', end: '12:00' }],
  Sat: [],
};

function makeState(overrides = {}) {
  return {
    subjects: [
      { id: 'sub-1', name: 'Algorithms', startingAttended: 0, startingHeld: 0 },
      { id: 'sub-2', name: 'Networks', startingAttended: 0, startingHeld: 0 },
    ],
    semester: {
      start: '2026-11-01',
      end: '2026-11-30',
      trackingStart: '2026-11-23', // Monday
    },
    timetable: baseTimetable,
    holidays: [],
    records: [],
    ...overrides,
  };
}

describe('classes utilities', () => {
  it('excludes a class ending later today and includes one that ended earlier today', () => {
    // Monday, 2026-11-23 at 11:30 local time
    const now = new Date(2026, 10, 23, 11, 30, 0);
    const state = makeState();

    const pending = getPendingClasses(state, now);

    expect(pending).toEqual([
      {
        date: '2026-11-23',
        slotId: 'mon-1',
        subjectId: 'sub-1',
        start: '09:00',
        end: '10:00',
      },
    ]);
  });

  it('does not include a class that has already been marked in records', () => {
    // Wednesday, 2026-11-25 at 12:00 local time
    const now = new Date(2026, 10, 25, 12, 0, 0);
    const state = makeState({
      records: [
        { date: '2026-11-23', slotId: 'mon-1', subjectId: 'sub-1', status: 'present' },
        { date: '2026-11-24', slotId: 'tue-1', subjectId: 'sub-1', status: 'cancelled' },
      ],
    });

    const pending = getPendingClasses(state, now);

    expect(pending.map((c) => `${c.date}:${c.slotId}`)).toEqual([
      '2026-11-25:wed-1',
      '2026-11-23:mon-2',
    ]);
  });

  it('produces no instances on a holiday date', () => {
    const instances = getClassInstances(
      baseTimetable,
      '2026-11-23',
      '2026-11-25',
      ['2026-11-24']
    );

    expect(instances.some((item) => item.date === '2026-11-24')).toBe(false);
    expect(instances.map((item) => item.date)).toEqual([
      '2026-11-23',
      '2026-11-23',
      '2026-11-25',
    ]);

    // Also verify getPendingClasses skips holidays
    const now = new Date(2026, 10, 25, 12, 0, 0);
    const pending = getPendingClasses(makeState({ holidays: ['2026-11-24'] }), now);
    expect(pending.some((item) => item.date === '2026-11-24')).toBe(false);
  });

  it('does not return anything before trackingStart (uses max of semester.start and trackingStart)', () => {
    // Wednesday, 2026-11-25 at 12:00 local time
    const now = new Date(2026, 10, 25, 12, 0, 0);
    const state = makeState({
      semester: {
        start: '2026-11-02', // Monday, much earlier
        end: '2026-11-30',
        trackingStart: '2026-11-24', // Tuesday
      },
    });

    const pending = getPendingClasses(state, now);

    expect(pending.every((item) => item.date >= '2026-11-24')).toBe(true);
    expect(pending.map((item) => `${item.date}:${item.slotId}`)).toEqual([
      '2026-11-25:wed-1',
      '2026-11-24:tue-1',
    ]);
  });

  it('does not include classes after semester.end', () => {
    // Friday, 2026-11-27 at 18:00 local time, but semester ended on Tuesday 2026-11-24
    const now = new Date(2026, 10, 27, 18, 0, 0);
    const state = makeState({
      semester: {
        start: '2026-11-01',
        end: '2026-11-24',
        trackingStart: '2026-11-23',
      },
    });

    const pending = getPendingClasses(state, now);

    expect(pending.map((item) => `${item.date}:${item.slotId}`)).toEqual([
      '2026-11-24:tue-1',
      '2026-11-23:mon-2',
      '2026-11-23:mon-1',
    ]);
  });

  it('handles dates around midnight accurately in local time', () => {
    // 00:05 AM on Wednesday, 2026-11-25 (in IST, UTC would still be 2026-11-24!)
    const justAfterMidnight = new Date(2026, 10, 25, 0, 5, 0);
    expect(formatLocalDate(justAfterMidnight)).toBe('2026-11-25');

    const state = makeState();
    const pendingAfterMidnight = getPendingClasses(state, justAfterMidnight);

    // Tuesday's and Monday's classes are pending, Wednesday's 09:00-10:00 class has not ended yet
    expect(pendingAfterMidnight.map((item) => `${item.date}:${item.slotId}`)).toEqual([
      '2026-11-24:tue-1',
      '2026-11-23:mon-2',
      '2026-11-23:mon-1',
    ]);

    // 23:59 PM on Tuesday, 2026-11-24
    const justBeforeMidnight = new Date(2026, 10, 24, 23, 59, 0);
    expect(formatLocalDate(justBeforeMidnight)).toBe('2026-11-24');

    const pendingBeforeMidnight = getPendingClasses(state, justBeforeMidnight);
    expect(pendingBeforeMidnight.map((item) => `${item.date}:${item.slotId}`)).toEqual([
      '2026-11-24:tue-1',
      '2026-11-23:mon-2',
      '2026-11-23:mon-1',
    ]);
  });

  it('naturally leaves Sundays empty', () => {
    // 2026-11-22 is a Sunday
    const instances = getClassInstances(baseTimetable, '2026-11-22', '2026-11-22');
    expect(instances).toEqual([]);
  });

  it('expands single-day, month-crossing, and legacy string holidays accurately', () => {
    const expanded = expandHolidays([
      '2026-11-20',
      { id: 'h1', start: '2026-11-24', end: '2026-11-24', label: 'Single day' },
      { id: 'h2', start: '2026-11-29', end: '2026-12-02', label: 'Break across month' },
    ]);

    expect(Array.from(expanded).sort()).toEqual([
      '2026-11-20',
      '2026-11-24',
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ]);

    const instances = getClassInstances(baseTimetable, '2026-11-23', '2026-11-25', [
      { id: 'h1', start: '2026-11-24', end: '2026-11-24', label: 'Mid-week off' },
    ]);
    expect(instances.some((item) => item.date === '2026-11-24')).toBe(false);
    expect(instances.map((item) => item.date)).toEqual([
      '2026-11-23',
      '2026-11-23',
      '2026-11-25',
    ]);
  });
});
