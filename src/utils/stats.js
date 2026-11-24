import { calculateBunks } from './attendance';

function normalizeTarget(rawTarget) {
  const num = Number(rawTarget);
  if (!Number.isFinite(num)) return 75;
  return Math.min(99, Math.max(1, Math.round(num)));
}

/**
 * Computes attendance stats for a single subject using its baseline counts
 * plus "present" and "absent" records ("cancelled" records are excluded).
 */
export function getSubjectStats(subject, records = [], target = 75) {
  let presentCount = 0;
  let absentCount = 0;

  for (const record of records) {
    if (record.subjectId !== subject.id) continue;
    if (record.status === 'present') {
      presentCount += 1;
    } else if (record.status === 'absent') {
      absentCount += 1;
    }
  }

  const attended = (subject.startingAttended ?? 0) + presentCount;
  const held = (subject.startingHeld ?? 0) + presentCount + absentCount;

  return {
    subjectId: subject.id,
    name: subject.name,
    attended,
    held,
    ...calculateBunks(attended, held, target),
  };
}

/**
 * Computes stats for every subject in state and an overall summary row.
 * Records referencing deleted subjectIds are ignored.
 */
export function getAllStats(state) {
  const subjects = state?.subjects ?? [];
  const records = state?.records ?? [];
  const target = normalizeTarget(state?.settings?.target ?? 75);

  const subjectStats = subjects.map((subject) => getSubjectStats(subject, records, target));

  const totalAttended = subjectStats.reduce((sum, item) => sum + item.attended, 0);
  const totalHeld = subjectStats.reduce((sum, item) => sum + item.held, 0);

  return {
    target,
    subjects: subjectStats,
    overall: {
      name: 'Overall',
      attended: totalAttended,
      held: totalHeld,
      ...calculateBunks(totalAttended, totalHeld, target),
    },
  };
}
