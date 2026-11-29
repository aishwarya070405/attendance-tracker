import { DEFAULT_APP_STATE, DAYS } from '../constants/defaults';
import { formatLocalDate } from './classes';

export const BACKUP_VERSION = 1;

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function getBackupFilename(now = new Date()) {
  return `attendance-backup-${formatLocalDate(now)}.json`;
}

export function createBackupPayload(state, now = new Date()) {
  return {
    version: BACKUP_VERSION,
    exportedAt: formatLocalDate(now),
    subjects: state?.subjects ?? [],
    semester: state?.semester ?? { ...DEFAULT_APP_STATE.semester },
    timetable: state?.timetable ?? { ...DEFAULT_APP_STATE.timetable },
    holidays: state?.holidays ?? [],
    records: state?.records ?? [],
    settings: state?.settings ?? { ...DEFAULT_APP_STATE.settings },
  };
}

/**
 * Validates parsed JSON backup data without throwing on malformed input.
 * Returns { ok, error, data }.
 */
export function validateBackup(data) {
  if (!isPlainObject(data)) {
    return {
      ok: false,
      error: 'That file does not contain a valid backup object.',
      data: null,
    };
  }

  const requiredKeys = ['subjects', 'semester', 'timetable', 'holidays', 'records'];
  for (const key of requiredKeys) {
    if (!(key in data)) {
      return {
        ok: false,
        error: `Backup file is missing "${key}".`,
        data: null,
      };
    }
  }

  if (!Array.isArray(data.subjects)) {
    return { ok: false, error: 'Backup "subjects" must be a list.', data: null };
  }

  if (!Array.isArray(data.holidays)) {
    return { ok: false, error: 'Backup "holidays" must be a list.', data: null };
  }

  if (!Array.isArray(data.records)) {
    return { ok: false, error: 'Backup "records" must be a list.', data: null };
  }

  if (!isPlainObject(data.semester)) {
    return { ok: false, error: 'Backup "semester" must be an object.', data: null };
  }

  if (!isPlainObject(data.timetable)) {
    return { ok: false, error: 'Backup "timetable" must be an object.', data: null };
  }

  const normalizedTimetable = {};
  for (const day of DAYS) {
    const slots = data.timetable[day];
    if (slots !== undefined && !Array.isArray(slots)) {
      return {
        ok: false,
        error: `Backup timetable for "${day}" must be a list.`,
        data: null,
      };
    }
    normalizedTimetable[day] = slots ?? [];
  }

  let normalizedSettings = { ...DEFAULT_APP_STATE.settings };
  if ('settings' in data && data.settings !== undefined) {
    if (!isPlainObject(data.settings)) {
      return { ok: false, error: 'Backup "settings" must be an object.', data: null };
    }
    if (data.settings.target !== undefined) {
      const targetNum = Number(data.settings.target);
      if (!Number.isFinite(targetNum)) {
        return { ok: false, error: 'Backup target percentage is not a valid number.', data: null };
      }
      normalizedSettings = {
        ...data.settings,
        target: Math.min(99, Math.max(1, Math.round(targetNum))),
      };
    } else {
      normalizedSettings = { ...DEFAULT_APP_STATE.settings, ...data.settings };
    }
  }

  return {
    ok: true,
    error: '',
    data: {
      subjects: data.subjects,
      semester: {
        start: typeof data.semester.start === 'string' ? data.semester.start : '',
        end: typeof data.semester.end === 'string' ? data.semester.end : '',
        trackingStart:
          typeof data.semester.trackingStart === 'string' ? data.semester.trackingStart : '',
      },
      timetable: normalizedTimetable,
      holidays: data.holidays,
      records: data.records,
      settings: normalizedSettings,
    },
  };
}
