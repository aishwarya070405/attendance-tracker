export const STORAGE_KEY = 'attendance-app';
export const SETUP_DRAFT_KEY = 'setup-draft';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DEFAULT_APP_STATE = {
  subjects: [],
  semester: {
    start: '',
    end: '',
    trackingStart: '',
  },
  timetable: {
    Mon: [],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
  },
  holidays: [],
  records: [],
  settings: {
    target: 75,
  },
};

export function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
