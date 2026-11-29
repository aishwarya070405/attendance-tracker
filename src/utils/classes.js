const WEEKDAY_KEYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Formats a Date object as 'YYYY-MM-DD' in the user's local timezone.
 * Never uses toISOString(), which converts to UTC and shifts early-morning local dates.
 */
export function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a 'YYYY-MM-DD' string into a local Date at 00:00:00.
 * Returns null for invalid strings or calendar dates (e.g. Feb 30).
 */
export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day, 0, 0, 0, 0);

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

function toLocalNoon(input) {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return new Date(input.getFullYear(), input.getMonth(), input.getDate(), 12, 0, 0, 0);
  }
  const parsed = parseLocalDate(input);
  if (!parsed) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0, 0);
}

export function formatLocalTime(date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Expands holiday entries (plain 'YYYY-MM-DD' strings or { start, end } range objects)
 * into a Set of every local 'YYYY-MM-DD' date covered.
 */
export function expandHolidays(holidays = []) {
  const set = new Set();
  if (!holidays) return set;

  for (const item of holidays) {
    if (typeof item === 'string') {
      const parsed = parseLocalDate(item);
      if (parsed) {
        set.add(formatLocalDate(parsed));
      }
      continue;
    }

    if (!item || typeof item !== 'object') continue;

    if (typeof item.start === 'string') {
      const startNoon = toLocalNoon(item.start);
      const endNoon = toLocalNoon(typeof item.end === 'string' && item.end ? item.end : item.start);
      if (!startNoon || !endNoon || endNoon < startNoon) continue;

      const cursor = new Date(startNoon.getTime());
      while (cursor <= endNoon) {
        set.add(formatLocalDate(cursor));
        cursor.setDate(cursor.getDate() + 1);
      }
    } else if (typeof item.date === 'string') {
      const parsed = parseLocalDate(item.date);
      if (parsed) {
        set.add(formatLocalDate(parsed));
      }
    }
  }

  return set;
}

/**
 * Returns every scheduled class occurrence from fromDate through toDate (inclusive),
 * skipping dates present in holidays.
 */
export function getClassInstances(timetable, fromDate, toDate, holidays = []) {
  const start = toLocalNoon(fromDate);
  const end = toLocalNoon(toDate);

  if (!start || !end || start > end || !timetable) {
    return [];
  }

  const holidaySet = expandHolidays(holidays);
  const instances = [];

  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    const dateStr = formatLocalDate(cursor);
    if (!holidaySet.has(dateStr)) {
      const weekdayKey = WEEKDAY_KEYS[cursor.getDay()];
      const daySlots = timetable[weekdayKey] ?? [];
      for (const slot of daySlots) {
        instances.push({
          date: dateStr,
          slotId: slot.id,
          subjectId: slot.subjectId,
          start: slot.start,
          end: slot.end,
        });
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return instances;
}

/**
 * Returns unmarked past class instances from max(semester.start, semester.trackingStart)
 * up to min(today, semester.end), excluding classes today whose end time has not passed.
 * Sorted newest first.
 */
export function getPendingClasses(state, now = new Date()) {
  const semester = state?.semester;
  if (!semester?.start || !semester?.end || !semester?.trackingStart) {
    return [];
  }

  const semStart = parseLocalDate(semester.start);
  const semEnd = parseLocalDate(semester.end);
  const trackingStart = parseLocalDate(semester.trackingStart);

  if (!semStart || !semEnd || !trackingStart || semEnd < semStart) {
    return [];
  }

  const todayStr = formatLocalDate(now);
  const nowTimeStr = formatLocalTime(now);

  const fromDateStr =
    semester.start >= semester.trackingStart ? semester.start : semester.trackingStart;
  const toDateStr = todayStr <= semester.end ? todayStr : semester.end;

  if (fromDateStr > toDateStr) {
    return [];
  }

  const recordedKeys = new Set(
    (state.records ?? []).map((record) => `${record.date}__${record.slotId}`)
  );

  const instances = getClassInstances(
    state.timetable,
    fromDateStr,
    toDateStr,
    state.holidays ?? []
  );

  const pending = instances.filter((instance) => {
    if (recordedKeys.has(`${instance.date}__${instance.slotId}`)) {
      return false;
    }

    if (instance.date === todayStr) {
      return Boolean(instance.end && nowTimeStr >= instance.end);
    }

    return instance.date < todayStr;
  });

  return pending.sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    const startCmp = b.start.localeCompare(a.start);
    if (startCmp !== 0) return startCmp;
    return b.end.localeCompare(a.end);
  });
}

/**
 * Formats a 'YYYY-MM-DD' date label as "Today", "Yesterday", or a readable full date.
 */
export function formatDateHeading(dateStr, now = new Date()) {
  const todayStr = formatLocalDate(now);
  if (dateStr === todayStr) return 'Today';

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (dateStr === formatLocalDate(yesterday)) return 'Yesterday';

  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;

  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getWeekdayKey(dateStr) {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return null;
  return WEEKDAY_KEYS[parsed.getDay()];
}
