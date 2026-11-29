import { describe, expect, it } from 'vitest';
import { createBackupPayload, getBackupFilename, validateBackup } from './backup';

const validBackup = {
  version: 1,
  subjects: [{ id: 's1', name: 'Algorithms', startingAttended: 5, startingHeld: 6 }],
  semester: { start: '2026-08-01', end: '2026-12-15', trackingStart: '2026-09-01' },
  timetable: {
    Mon: [{ id: 'slot-1', subjectId: 's1', start: '09:00', end: '10:00' }],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
  },
  holidays: [{ id: 'h1', start: '2026-11-01', end: '2026-11-01', label: 'Holiday' }],
  records: [{ date: '2026-09-07', slotId: 'slot-1', subjectId: 's1', status: 'present' }],
  settings: { target: 80 },
};

describe('backup utilities', () => {
  it('passes a valid backup file', () => {
    const result = validateBackup(validBackup);

    expect(result.ok).toBe(true);
    expect(result.error).toBe('');
    expect(result.data.subjects).toEqual(validBackup.subjects);
    expect(result.data.settings.target).toBe(80);
  });

  it('fails when a required key is missing', () => {
    const { records, ...missingRecords } = validBackup;
    const result = validateBackup(missingRecords);

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/records/i);
    expect(result.data).toBeNull();
  });

  it('fails when fields have the wrong types', () => {
    expect(validateBackup({ ...validBackup, subjects: 'not-an-array' }).ok).toBe(false);
    expect(validateBackup({ ...validBackup, holidays: {} }).ok).toBe(false);
    expect(validateBackup({ ...validBackup, semester: [] }).ok).toBe(false);
    expect(validateBackup({ ...validBackup, timetable: { Mon: 'bad' } }).ok).toBe(false);
    expect(validateBackup({ ...validBackup, settings: { target: 'abc' } }).ok).toBe(false);
  });

  it('handles null, string, number, and array inputs without crashing', () => {
    for (const garbage of [null, undefined, 'hello', 42, true, [1, 2, 3]]) {
      const result = validateBackup(garbage);
      expect(result.ok).toBe(false);
      expect(result.data).toBeNull();
      expect(typeof result.error).toBe('string');
    }
  });

  it('loads an older backup without settings using default target 75', () => {
    const { settings, ...oldBackup } = validBackup;
    const result = validateBackup(oldBackup);

    expect(result.ok).toBe(true);
    expect(result.data.settings).toEqual({ target: 75 });
  });

  it('creates a versioned payload and local-date filename', () => {
    // 00:15 AM IST (UTC would be previous date)
    const earlyMorning = new Date(2026, 10, 26, 0, 15, 0);
    const filename = getBackupFilename(earlyMorning);
    const payload = createBackupPayload(validBackup, earlyMorning);

    expect(filename).toBe('attendance-backup-2026-11-26.json');
    expect(payload.version).toBe(1);
    expect(payload.exportedAt).toBe('2026-11-26');
  });
});
