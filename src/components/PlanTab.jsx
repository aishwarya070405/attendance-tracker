import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { formatLocalDate } from '../utils/classes';
import { whatIfSkip } from '../utils/planner';
import { getPlanStatusMeta } from '../constants/plantTheme';
import Plant from './Plant';
import { Button, Card, ForestHeader, Row, StatusBadge } from './ui';

function getPlanSummary(plan) {
  if (plan.total === 0) return 'No classes recorded yet.';
  if (plan.remaining === 0) return `Completed. Final: ${plan.currentPercent ?? 0}%.`;
  if (!plan.feasible) {
    return `Even attending all remaining ends at ${plan.maxPossiblePercent}%.`;
  }
  const leafUnit = plan.canSkip === 1 ? 'spare leaf' : 'spare leaves';
  return `${plan.remaining} classes left · Need ${plan.mustAttend} more · ${plan.canSkip} ${leafUnit}`;
}

export default function PlanTab({
  state,
  plans,
  now,
  isStandalone,
  isOnline,
  onGoToToday,
  onGoToSetup,
}) {
  const todayStr = formatLocalDate(now);
  const { semester, subjects } = state;

  const hasValidDates = Boolean(
    semester?.start && semester?.end && semester?.trackingStart && semester.end >= semester.start
  );

  const defaultSkipDate =
    hasValidDates && todayStr < semester.start
      ? semester.start
      : hasValidDates && todayStr > semester.end
        ? semester.end
        : todayStr;

  const [skipDate, setSkipDate] = useState(defaultSkipDate);
  const [whatIfOpen, setWhatIfOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const isSemesterOver = hasValidDates && todayStr > semester.end;
  const headerSubtitle = !hasValidDates
    ? 'Semester dates needed'
    : isSemesterOver
      ? 'Semester complete'
      : `Through ${semester.end} · Target ${plans.target}%`;

  const whatIfResults = hasValidDates ? whatIfSkip(state, now, skipDate) : [];

  return (
    <div>
      <ForestHeader
        subtitle={headerSubtitle}
        headline="Semester Plan"
        isStandalone={isStandalone}
        isOnline={isOnline}
      />

      <div className="mx-auto max-w-[480px] space-y-6 px-4 pt-6">
        {!hasValidDates ? (
          <Card className="space-y-4">
            <p className="text-base font-semibold text-ink">
              Set your semester dates in Setup to view your plan.
            </p>
            <Button variant="primary" onClick={() => onGoToSetup('semester')}>
              Go to Setup
            </Button>
          </Card>
        ) : subjects.length === 0 ? (
          <Card className="space-y-4">
            <p className="text-base font-semibold text-ink">
              Add your subjects in Setup to build your semester plan.
            </p>
            <Button variant="primary" onClick={() => onGoToSetup('subjects')}>
              Go to Setup
            </Button>
          </Card>
        ) : (
          <>
            {plans.pendingUnmarked > 0 && (
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-normal text-muted">
                  {plans.pendingUnmarked} unmarked{' '}
                  {plans.pendingUnmarked === 1 ? 'class is' : 'classes are'} excluded.
                </p>
                <Button variant="ghost" onClick={onGoToToday}>
                  Go to Today
                </Button>
              </div>
            )}

            <ul className="space-y-4">
              {plans.subjects.map((plan) => {
                const meta = getPlanStatusMeta(plan);

                return (
                  <li key={plan.subjectId}>
                    <Card tone={meta.tone} className="p-4">
                      <div className="flex items-center gap-3">
                        <Plant stage={meta.stage} size={56} className="shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h2 className="truncate text-xl font-extrabold text-ink">
                              {plan.name}
                            </h2>
                            <StatusBadge label={meta.label} tone={meta.tone} />
                          </div>
                          <p className="mt-1 text-sm font-semibold text-ink">
                            {getPlanSummary(plan)}
                          </p>
                        </div>
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>

            <section>
              <button
                type="button"
                onClick={() => setWhatIfOpen((prev) => !prev)}
                aria-expanded={whatIfOpen}
                className="flex min-h-[48px] w-full items-center justify-between rounded-[24px] border border-border bg-surface px-6 py-3 text-left text-sm font-semibold text-ink shadow-[0_8px_24px_rgba(18,38,27,0.08)]"
              >
                <span>What if I skip a day?</span>
                <ChevronDown
                  className={`h-4 w-4 text-muted transition-transform duration-200 ${
                    whatIfOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {whatIfOpen && (
                  <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <Card className="mt-3 space-y-4">
                      <div>
                        <label
                          htmlFor="what-if-date"
                          className="block text-xs font-extrabold tracking-wider text-muted uppercase"
                        >
                          Pick a date
                        </label>
                        <input
                          id="what-if-date"
                          type="date"
                          min={todayStr >= semester.start ? todayStr : semester.start}
                          max={semester.end}
                          value={skipDate}
                          onChange={(e) => setSkipDate(e.target.value)}
                          className="mt-2 min-h-[48px] w-full rounded-[16px] border border-border bg-surface px-4 text-base text-ink focus:border-forest focus:outline-none"
                        />
                      </div>

                      {whatIfResults.length === 0 ? (
                        <p className="text-sm font-normal text-muted">
                          No remaining classes scheduled on {skipDate || 'that date'}.
                        </p>
                      ) : (
                        <ul className="divide-y divide-border">
                          {whatIfResults.map((item) => (
                            <li key={item.subjectId}>
                              <Row>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-ink">
                                    {item.name}
                                  </p>
                                  <p className="mt-1 text-xs font-normal text-muted">
                                    {item.classes.map((c) => `${c.start}–${c.end}`).join(', ')} ·{' '}
                                    {item.atRisk
                                      ? 'Puts you below target'
                                      : `${item.spareAfter} ${
                                          item.spareAfter === 1 ? 'spare leaf' : 'spare leaves'
                                        } left`}
                                  </p>
                                </div>
                                <StatusBadge
                                  label={item.atRisk ? 'Wilting' : 'Growing well'}
                                  tone={item.atRisk ? 'wilted' : 'healthy'}
                                />
                              </Row>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
