import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { getSpareLeafCopy, getStatusMeta } from '../constants/plantTheme';
import Plant from './Plant';
import { Button, Card, ForestHeader, StatusBadge } from './ui';

export default function StatsTab({
  stats,
  pendingCount,
  isStandalone,
  isOnline,
  onGoToToday,
  onGoToSetup,
}) {
  const [expandedId, setExpandedId] = useState(null);
  const shouldReduceMotion = useReducedMotion();
  const { subjects, target } = stats;

  const attentionCount = subjects.filter(
    (s) => s.held > 0 && (s.status === 'danger' || s.status === 'borderline')
  ).length;

  const headerHeadline =
    subjects.length === 0
      ? 'No subjects yet'
      : attentionCount === 0
        ? 'All plants are happy'
        : `${attentionCount} ${attentionCount === 1 ? 'subject needs' : 'subjects need'} attention`;

  const sortedSubjects = [...subjects].sort((a, b) => {
    if (a.held === 0 && b.held === 0) return a.name.localeCompare(b.name);
    if (a.held === 0) return 1;
    if (b.held === 0) return -1;
    const pctCmp = a.percentage - b.percentage;
    return pctCmp !== 0 ? pctCmp : a.name.localeCompare(b.name);
  });

  return (
    <div>
      <ForestHeader
        subtitle={`Target ${target}% per subject`}
        headline={headerHeadline}
        isStandalone={isStandalone}
        isOnline={isOnline}
      />

      <div className="mx-auto max-w-[480px] space-y-6 px-4 pt-6">
        {pendingCount > 0 && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-normal text-muted">
              {pendingCount} {pendingCount === 1 ? 'class is' : 'classes are'} unmarked and not
              counted.
            </p>
            <Button variant="ghost" onClick={onGoToToday}>
              Go to Today
            </Button>
          </div>
        )}

        {subjects.length === 0 ? (
          <Card className="space-y-4">
            <p className="text-base font-semibold text-ink">
              Add your subjects in Setup to track each plant.
            </p>
            <Button variant="primary" onClick={() => onGoToSetup('subjects')}>
              Go to Setup
            </Button>
          </Card>
        ) : (
          <ul className="space-y-8 pt-2">
            {sortedSubjects.map((stat) => {
              const meta = getStatusMeta(stat);
              const isExpanded = expandedId === stat.subjectId;
              const hasHeld = stat.held > 0;

              return (
                <li key={stat.subjectId}>
                  <Card tone={meta.tone} className="relative overflow-visible">
                    {/* Plant poking out over top-right edge */}
                    <div className="pointer-events-none absolute -top-6 right-4">
                      <Plant stage={meta.stage} size={96} />
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : stat.subjectId)}
                      aria-expanded={isExpanded}
                      className="block w-full text-left"
                    >
                      <div className="pr-24">
                        <StatusBadge label={meta.label} tone={meta.tone} />
                        <h2 className="font-display mt-3 text-display-sm font-extrabold text-ink">
                          {stat.name}
                        </h2>
                      </div>

                      <p className="font-display mt-4 text-display-lg font-extrabold text-ink">
                        {hasHeld ? `${stat.percentage}%` : '—'}
                      </p>

                      <p className="mt-2 text-base font-semibold text-ink">
                        {getSpareLeafCopy(stat)}
                      </p>
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-4 space-y-1 rounded-[16px] border border-ink/15 bg-surface/85 p-4 text-sm text-ink">
                            <p className="font-semibold">
                              Attended {stat.attended} of {stat.held} classes
                            </p>
                            <p className="text-xs font-normal text-muted">
                              Target: {target}% · Tap again to collapse
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
