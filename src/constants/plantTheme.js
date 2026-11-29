/**
 * Maps stats and planner outputs into plant stage (1-4), status labels,
 * color-blocked card styles, and spare-leaf copy.
 */
export function getPlantStageFromStats(stat) {
  if (!stat || !stat.held || stat.held <= 0) return 2;
  if (stat.status === 'danger') return 1;
  if (stat.status === 'borderline') return 2;
  if (stat.percentage !== null && stat.percentage >= 90) return 4;
  return 3;
}

export function getStatusMeta(stat) {
  if (!stat || !stat.held || stat.held <= 0) {
    return {
      stage: 2,
      label: 'No data',
      tone: 'neutral',
    };
  }

  if (stat.status === 'danger') {
    return {
      stage: 1,
      label: 'Wilting',
      tone: 'wilted',
    };
  }

  if (stat.status === 'borderline') {
    return {
      stage: 2,
      label: 'Thirsty',
      tone: 'dry',
    };
  }

  if (stat.percentage !== null && stat.percentage >= 90) {
    return {
      stage: 4,
      label: 'Thriving',
      tone: 'healthy',
    };
  }

  return {
    stage: 3,
    label: 'Growing well',
    tone: 'healthy',
  };
}

export function getPlanStatusMeta(plan) {
  if (!plan || plan.total === 0) {
    return {
      stage: 2,
      label: 'No data',
      tone: 'neutral',
    };
  }

  if (plan.remaining === 0) {
    if (!plan.feasible) {
      return { stage: 1, label: 'Wilting', tone: 'wilted' };
    }
    if (plan.currentPercent !== null && plan.currentPercent >= 90) {
      return { stage: 4, label: 'Thriving', tone: 'healthy' };
    }
    return { stage: 3, label: 'Growing well', tone: 'healthy' };
  }

  if (!plan.feasible) {
    return { stage: 1, label: 'Wilting', tone: 'wilted' };
  }

  if (plan.canSkip === 0) {
    return { stage: 2, label: 'Thirsty', tone: 'dry' };
  }

  if (plan.currentPercent !== null && plan.currentPercent >= 90) {
    return { stage: 4, label: 'Thriving', tone: 'healthy' };
  }

  return { stage: 3, label: 'Growing well', tone: 'healthy' };
}

export function getSpareLeafCopy(stat) {
  if (!stat || !stat.held || stat.held <= 0) {
    return 'No classes recorded yet.';
  }

  if (stat.status === 'danger') {
    const unit = stat.mustAttend === 1 ? 'class' : 'classes';
    return `Attend the next ${stat.mustAttend} ${unit} in a row to recover.`;
  }

  if (stat.canMiss === 0) {
    return 'No spare leaves. Show up for the next one.';
  }

  const unit = stat.canMiss === 1 ? 'spare leaf' : 'spare leaves';
  return `${stat.canMiss} ${unit} left`;
}
