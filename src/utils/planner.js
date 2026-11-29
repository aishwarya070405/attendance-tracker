import {
  formatLocalDate,
  formatLocalTime,
  getClassInstances,
  getPendingClasses,
  parseLocalDate,
} from './classes';
import { getSubjectStats } from './stats';

function normalizeTarget(rawTarget) {
  const num = Number(rawTarget);
  if (!Number.isFinite(num)) return 75;
  return Math.min(99, Math.max(1, Math.round(num)));
}

/**
 * Returns remaining scheduled class instances from max(now, semester.start) through
 * semester.end (inclusive), excluding classes that have already ended today, holidays,
 * and classes that already have a record. Grouped by subjectId.
 */
export function getRemainingInstances(state, now = new Date()) {
  const grouped = {};
  for (const subject of state?.subjects ?? []) {
    grouped[subject.id] = [];
  }

  const semester = state?.semester;
  if (!semester?.start || !semester?.end) {
    return grouped;
  }

  const semStart = parseLocalDate(semester.start);
  const semEnd = parseLocalDate(semester.end);
  if (!semStart || !semEnd || semEnd < semStart) {
    return grouped;
  }

  const todayStr = formatLocalDate(now);
  const nowTimeStr = formatLocalTime(now);
  const fromDateStr = todayStr >= semester.start ? todayStr : semester.start;

  if (fromDateStr > semester.end) {
    return grouped;
  }

  const recordedKeys = new Set(
    (state.records ?? []).map((record) => `${record.date}__${record.slotId}`)
  );

  const instances = getClassInstances(
    state.timetable,
    fromDateStr,
    semester.end,
    state.holidays ?? []
  );

  for (const instance of instances) {
    if (recordedKeys.has(`${instance.date}__${instance.slotId}`)) {
      continue;
    }

    if (instance.date === todayStr && (!instance.end || instance.end <= nowTimeStr)) {
      continue;
    }

    if (!grouped[instance.subjectId]) {
      grouped[instance.subjectId] = [];
    }
    grouped[instance.subjectId].push(instance);
  }

  return grouped;
}

function buildPlanMetrics(attended, held, remainingCount, target) {
  const remaining = Math.max(0, Number(remainingCount) || 0);
  const total = held + remaining;

  if (total === 0) {
    return {
      attended,
      held,
      remaining,
      total: 0,
      needed: 0,
      mustAttend: 0,
      canSkip: 0,
      feasible: true,
      maxPossiblePercent: null,
      currentPercent: null,
    };
  }

  const safeTarget = normalizeTarget(target);
  const needed = Math.ceil((safeTarget * total) / 100);
  const mustAttend = Math.max(0, needed - attended);
  const feasible = mustAttend <= remaining;
  const canSkip = feasible ? remaining - mustAttend : 0;
  const maxPossiblePercent = Math.round(((attended + remaining) / total) * 1000) / 10;
  const currentPercent = held > 0 ? Math.round((attended / held) * 1000) / 10 : null;

  return {
    attended,
    held,
    remaining,
    total,
    needed,
    mustAttend,
    canSkip,
    feasible,
    maxPossiblePercent,
    currentPercent,
  };
}

/**
 * Computes the end-of-semester plan for a single subject.
 */
export function getSubjectPlan(subject, records = [], remainingCount = 0, target = 75) {
  const { attended, held } = getSubjectStats(subject, records, target);

  return {
    subjectId: subject.id,
    name: subject.name,
    ...buildPlanMetrics(attended, held, remainingCount, target),
  };
}

/**
 * Computes end-of-semester plans for every subject plus an overall summary row
 * and the count of unmarked past classes (pendingUnmarked).
 */
export function getAllPlans(state, now = new Date()) {
  const subjects = state?.subjects ?? [];
  const records = state?.records ?? [];
  const target = normalizeTarget(state?.settings?.target ?? 75);
  const remainingBySubject = getRemainingInstances(state, now);
  const pendingUnmarked = getPendingClasses(state, now).length;

  const subjectPlans = subjects.map((subject) =>
    getSubjectPlan(subject, records, (remainingBySubject[subject.id] ?? []).length, target)
  );

  const totalAttended = subjectPlans.reduce((sum, plan) => sum + plan.attended, 0);
  const totalHeld = subjectPlans.reduce((sum, plan) => sum + plan.held, 0);
  const totalRemaining = subjectPlans.reduce((sum, plan) => sum + plan.remaining, 0);

  return {
    target,
    subjects: subjectPlans,
    overall: {
      name: 'Overall',
      ...buildPlanMetrics(totalAttended, totalHeld, totalRemaining, target),
    },
    pendingUnmarked,
    remainingBySubject,
  };
}

/**
 * Simulates skipping every remaining class on dateString and reports for each
 * affected subject whether it stays safe or becomes "at risk".
 */
export function whatIfSkip(state, now = new Date(), dateString) {
  if (!parseLocalDate(dateString)) {
    return [];
  }

  const plans = getAllPlans(state, now);
  const planBySubject = new Map(plans.subjects.map((plan) => [plan.subjectId, plan]));
  const results = [];

  for (const subject of state?.subjects ?? []) {
    const dayClasses = (plans.remainingBySubject[subject.id] ?? []).filter(
      (instance) => instance.date === dateString
    );

    if (dayClasses.length === 0) continue;

    const plan = planBySubject.get(subject.id);
    const skippedCount = dayClasses.length;
    const spareAfter = plan.canSkip - skippedCount;
    const atRisk = !plan.feasible || spareAfter < 0;

    results.push({
      subjectId: subject.id,
      name: subject.name,
      classes: dayClasses,
      skippedCount,
      canSkipBefore: plan.canSkip,
      feasibleBefore: plan.feasible,
      spareAfter,
      atRisk,
      status: atRisk ? 'at risk' : 'safe',
    });
  }

  return results;
}
