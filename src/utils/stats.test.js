import { describe, expect, it } from 'vitest';
import { getAllStats, getSubjectStats } from './stats';

describe('stats utilities', () => {
  it('combines baseline counts with present and absent records', () => {
    const subject = {
      id: 'sub-1',
      name: 'Operating Systems',
      startingAttended: 10,
      startingHeld: 12,
    };
    const records = [
      { date: '2026-11-20', slotId: 's1', subjectId: 'sub-1', status: 'present' },
      { date: '2026-11-21', slotId: 's2', subjectId: 'sub-1', status: 'present' },
      { date: '2026-11-22', slotId: 's3', subjectId: 'sub-1', status: 'present' },
      { date: '2026-11-23', slotId: 's4', subjectId: 'sub-1', status: 'absent' },
    ];

    const stats = getSubjectStats(subject, records, 75);

    expect(stats.name).toBe('Operating Systems');
    expect(stats.attended).toBe(13);
    expect(stats.held).toBe(16);
    expect(stats.percentage).toBe(81.3);
    expect(stats.canMiss).toBe(1);
    expect(stats.mustAttend).toBe(0);
    expect(stats.status).toBe('safe');
  });

  it('does not count cancelled records toward attended or held', () => {
    const subject = {
      id: 'sub-1',
      name: 'Networks',
      startingAttended: 10,
      startingHeld: 12,
    };
    const records = [
      { date: '2026-11-20', slotId: 's1', subjectId: 'sub-1', status: 'cancelled' },
      { date: '2026-11-21', slotId: 's2', subjectId: 'sub-1', status: 'cancelled' },
    ];

    const stats = getSubjectStats(subject, records, 75);

    expect(stats.attended).toBe(10);
    expect(stats.held).toBe(12);
  });

  it('ignores records for deleted subjectIds without crashing', () => {
    const state = {
      subjects: [
        { id: 'sub-1', name: 'DBMS', startingAttended: 8, startingHeld: 10 },
      ],
      records: [
        { date: '2026-11-20', slotId: 's1', subjectId: 'sub-1', status: 'present' },
        { date: '2026-11-21', slotId: 's2', subjectId: 'deleted-sub', status: 'absent' },
        { date: '2026-11-22', slotId: 's3', subjectId: 'deleted-sub', status: 'present' },
      ],
    };

    const result = getAllStats(state);

    expect(result.subjects).toHaveLength(1);
    expect(result.subjects[0].attended).toBe(9);
    expect(result.subjects[0].held).toBe(11);
    expect(result.overall.attended).toBe(9);
    expect(result.overall.held).toBe(11);
  });

  it('computes the overall row as the sum of all subjects and defaults target to 75', () => {
    const state = {
      subjects: [
        { id: 'sub-1', name: 'Maths', startingAttended: 10, startingHeld: 12 },
        { id: 'sub-2', name: 'Physics', startingAttended: 5, startingHeld: 10 },
      ],
      records: [
        { date: '2026-11-20', slotId: 's1', subjectId: 'sub-1', status: 'present' },
        { date: '2026-11-21', slotId: 's2', subjectId: 'sub-2', status: 'absent' },
      ],
    };

    const result = getAllStats(state);

    expect(result.target).toBe(75);
    expect(result.subjects[0].attended).toBe(11);
    expect(result.subjects[0].held).toBe(13);
    expect(result.subjects[1].attended).toBe(5);
    expect(result.subjects[1].held).toBe(11);
    expect(result.overall.attended).toBe(16);
    expect(result.overall.held).toBe(24);
  });

  it('gives different can-miss / must-attend numbers for target 80 vs 75', () => {
    const baseState = {
      subjects: [
        { id: 'sub-1', name: 'Compilers', startingAttended: 16, startingHeld: 20 },
      ],
      records: [],
    };

    const at75 = getAllStats({ ...baseState, settings: { target: 75 } });
    const at80 = getAllStats({ ...baseState, settings: { target: 80 } });

    expect(at75.subjects[0].canMiss).toBe(1);
    expect(at80.subjects[0].canMiss).toBe(0);
  });
});
