import { motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { Button } from './ui';

const SWIPE_DISTANCE = 90;
const SWIPE_VELOCITY = 500;

function getPlanHint(subjectPlan) {
  if (!subjectPlan || subjectPlan.total === 0) return null;
  if (!subjectPlan.feasible) return 'Below target — attend to recover';
  if (subjectPlan.canSkip === 0) return 'No spare leaves left';
  const unit = subjectPlan.canSkip === 1 ? 'spare leaf' : 'spare leaves';
  return `${subjectPlan.canSkip} ${unit} left`;
}

export default function SwipeClassCard({
  item,
  dateLabel,
  subjectName,
  subjectPlan,
  onMark,
  canMarkDayPresent,
  onMarkDayPresent,
}) {
  const shouldReduceMotion = useReducedMotion();
  const x = useMotionValue(0);

  const presentOpacity = useTransform(x, [12, 85], [0, 1]);
  const absentOpacity = useTransform(x, [-12, -85], [0, 1]);

  const hintText = getPlanHint(subjectPlan);

  const handleDragEnd = (_, info) => {
    if (info.offset.x >= SWIPE_DISTANCE || info.velocity.x >= SWIPE_VELOCITY) {
      onMark(item, 'present');
      return;
    }
    if (info.offset.x <= -SWIPE_DISTANCE || info.velocity.x <= -SWIPE_VELOCITY) {
      onMark(item, 'absent');
    }
  };

  return (
    <div className="space-y-4">
      <motion.div
        key={`${item.date}__${item.slotId}`}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, transition: { duration: 0.14 } }}
        className="relative overflow-hidden rounded-[24px] border border-border bg-surface shadow-[0_8px_24px_rgba(18,38,27,0.08)]"
      >
        {/* Swipe right: soft green with leaf-shaped hint */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: presentOpacity }}
          className="pointer-events-none absolute inset-0 flex items-center bg-healthy-fill pl-6"
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-extrabold text-ink">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M19 5C11 5 6 10 6 18C14 18 19 13 19 5Z" fill="#2E9E4F" />
            </svg>
            <span>Present</span>
          </span>
        </motion.div>

        {/* Swipe left: soft coral with Absent */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: absentOpacity }}
          className="pointer-events-none absolute inset-0 flex items-center justify-end bg-wilted-fill pr-6"
        >
          <span className="inline-flex items-center rounded-full bg-surface px-4 py-2 text-sm font-extrabold text-ink">
            Absent
          </span>
        </motion.div>

        {/* Foreground draggable white card */}
        <motion.div
          style={{ x }}
          drag="x"
          dragDirectionLock
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.4}
          dragSnapToOrigin
          dragTransition={{ bounceStiffness: 420, bounceDamping: 36 }}
          onDragEnd={handleDragEnd}
          className="relative z-10 touch-pan-y cursor-grab bg-surface p-6 active:cursor-grabbing"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold tracking-wider text-muted uppercase">
              {dateLabel}
            </span>
            {canMarkDayPresent && (
              <Button
                variant="ghost"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={onMarkDayPresent}
                className="text-xs"
              >
                Mark all present
              </Button>
            )}
          </div>

          <h2 className="font-display mt-3 text-display-sm font-extrabold text-ink">
            {subjectName}
          </h2>
          <p className="mt-2 text-base font-normal text-muted">
            {item.start} – {item.end}
          </p>

          {hintText && (
            <p className="mt-3 text-xs font-semibold text-muted">{hintText}</p>
          )}
        </motion.div>
      </motion.div>

      {/* Three equal pill buttons under the card */}
      <div className="grid grid-cols-3 gap-2">
        <Button variant="primary" onClick={() => onMark(item, 'present')}>
          Present
        </Button>
        <Button variant="secondary" onClick={() => onMark(item, 'absent')}>
          Absent
        </Button>
        <Button variant="secondary" onClick={() => onMark(item, 'cancelled')}>
          No class
        </Button>
      </div>
    </div>
  );
}
