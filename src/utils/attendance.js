/**
 * Calculates attendance percentage, safe bunk allowance, recovery count, and status zone.
 */
export function calculateBunks(attended, held, target = 75) {
  const safeTarget = Math.min(99, Math.max(1, Math.round(Number(target) || 75)));

  if (!held || held <= 0) {
    return {
      percentage: null,
      canMiss: 0,
      mustAttend: 0,
      status: 'neutral',
    };
  }

  const percentage = Math.round((attended / held) * 1000) / 10;

  if (attended * 100 >= safeTarget * held) {
    const maxHeld = Math.floor((attended * 100) / safeTarget);
    const canMiss = Math.max(0, maxHeld - held);
    const isSafe = percentage === 100 || (canMiss > 0 && percentage >= safeTarget + 5);

    return {
      percentage,
      canMiss,
      mustAttend: 0,
      status: isSafe ? 'safe' : 'borderline',
    };
  }

  const mustAttend = Math.ceil((safeTarget * held - 100 * attended) / (100 - safeTarget));

  return {
    percentage,
    canMiss: 0,
    mustAttend,
    status: 'danger',
  };
}
