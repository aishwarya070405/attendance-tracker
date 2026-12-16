import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { formatDateHeading } from '../utils/classes';
import Plant from './Plant';
import LeafBurst from './LeafBurst';
import SwipeClassCard from './SwipeClassCard';
import AlreadyMarkedSection from './AlreadyMarkedSection';
import { Button, Card, ForestHeader, Row, SectionTitle } from './ui';

function getSetupStatus(state) {
  const hasSubjects = state.subjects.length > 0;
  const { start, end, trackingStart } = state.semester;
  const hasSemesterDates = Boolean(start && end && trackingStart);
  const validSemesterDates =
    hasSemesterDates && end >= start && trackingStart >= start && trackingStart <= end;
  const hasTimetable = Object.values(state.timetable).some((slots) => slots.length > 0);

  const missing = [];
  if (!hasSubjects) missing.push({ subTab: 'subjects', label: 'Add your subjects' });
  if (!validSemesterDates) {
    missing.push({
      subTab: 'semester',
      label: hasSemesterDates ? 'Fix semester date range' : 'Set semester dates',
    });
  }
  if (!hasTimetable) missing.push({ subTab: 'timetable', label: 'Add weekly timetable slots' });
  return missing;
}

export default function TodayTab({
  state,
  pendingClasses,
  plans,
  now,
  isStandalone,
  isOnline,
  installHelper,
  onMarkClass,
  onMarkDayPresent,
  onUpdateRecordStatus,
  onDeleteRecord,
  onGoToSetup,
}) {
  const [burstKey, setBurstKey] = useState(0);
  const [wateredStage, setWateredStage] = useState(3);
  const prevPendingRef = useRef(pendingClasses.length);

  useEffect(() => {
    const prevCount = prevPendingRef.current;
    prevPendingRef.current = pendingClasses.length;

    if (prevCount > 0 && pendingClasses.length === 0) {
      setWateredStage(2);
      const id = setTimeout(() => setWateredStage(4), 40);
      return () => clearTimeout(id);
    }
  }, [pendingClasses.length]);

  const missingSetup = getSetupStatus(state);

  const formattedToday = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const userName = state.settings?.userName?.trim();
  const headerSubtitle = userName ? `Hi ${userName} · ${formattedToday}` : formattedToday;

  const subjectById = new Map(state.subjects.map((s) => [s.id, s]));
  const planBySubjectId = new Map((plans?.subjects ?? []).map((p) => [p.subjectId, p]));

  const currentItem = pendingClasses[0] ?? null;
  const remainingAfterCurrent = Math.max(0, pendingClasses.length - 1);
  const dayItems = currentItem
    ? pendingClasses.filter((c) => c.date === currentItem.date)
    : [];

  const showInstallBanner =
    !installHelper.isStandalone &&
    !installHelper.dismissed &&
    (installHelper.canPrompt || installHelper.isIos);

  const headerHeadline =
    missingSetup.length > 0
      ? 'Finish setup'
      : pendingClasses.length === 0
        ? '0 classes to mark'
        : `${pendingClasses.length} ${pendingClasses.length === 1 ? 'class' : 'classes'} to mark`;

  const handleMark = (item, status) => {
    if (status === 'present') {
      setBurstKey((prev) => prev + 1);
    }
    onMarkClass(item, status);
  };

  const handleMarkDay = (items) => {
    setBurstKey((prev) => prev + 1);
    onMarkDayPresent(items);
  };

  return (
    <div>
      <ForestHeader
        subtitle={headerSubtitle}
        headline={headerHeadline}
        isStandalone={isStandalone}
        isOnline={isOnline}
      />

      <div className="mx-auto max-w-[480px] space-y-6 px-4 pt-6">
        {showInstallBanner && (
          <Card className="flex items-center justify-between gap-3 p-4">
            <p className="min-w-0 flex-1 text-sm font-semibold text-ink">
              {installHelper.canPrompt
                ? 'Install Spare Leaf for offline access.'
                : 'Tap Share, then Add to Home Screen.'}
            </p>
            <div className="flex shrink-0 items-center gap-2">
              {installHelper.canPrompt && (
                <Button variant="secondary" onClick={installHelper.promptInstall}>
                  Install
                </Button>
              )}
              <button
                type="button"
                onClick={installHelper.dismiss}
                aria-label="Dismiss install hint"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted hover:bg-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </Card>
        )}

        <div className="relative">
          <LeafBurst burstKey={burstKey} />

          {missingSetup.length > 0 ? (
            <Card className="space-y-4">
              <SectionTitle>Setup needed</SectionTitle>
              <ul className="divide-y divide-border">
                {missingSetup.map((step) => (
                  <li key={step.subTab}>
                    <Row onClick={() => onGoToSetup(step.subTab)}>
                      <span className="text-sm font-semibold text-ink">{step.label}</span>
                      <span className="text-sm font-semibold text-forest">Open</span>
                    </Row>
                  </li>
                ))}
              </ul>
              <Button
                variant="primary"
                className="w-full"
                onClick={() => onGoToSetup(missingSetup[0].subTab)}
              >
                Go to Setup
              </Button>
            </Card>
          ) : currentItem ? (
            <div className="space-y-3">
              <AnimatePresence mode="wait" initial={false}>
                <SwipeClassCard
                  key={`${currentItem.date}__${currentItem.slotId}`}
                  item={currentItem}
                  dateLabel={formatDateHeading(currentItem.date, now)}
                  subjectName={subjectById.get(currentItem.subjectId)?.name ?? 'Unknown subject'}
                  subjectPlan={planBySubjectId.get(currentItem.subjectId)}
                  onMark={handleMark}
                  canMarkDayPresent={dayItems.length > 1}
                  onMarkDayPresent={() => handleMarkDay(dayItems)}
                />
              </AnimatePresence>

              <p className="text-xs font-semibold text-muted">
                {remainingAfterCurrent > 0
                  ? `${remainingAfterCurrent} more after this`
                  : 'Last class in queue'}
              </p>
            </div>
          ) : (
            <Card className="flex flex-col items-center py-8 text-center">
              <Plant stage={wateredStage} size={120} />
              <p className="mt-4 text-xl font-extrabold text-ink">
                All watered. Nothing left to mark.
              </p>
            </Card>
          )}
        </div>

        <AlreadyMarkedSection
          subjects={state.subjects}
          timetable={state.timetable}
          records={state.records ?? []}
          now={now}
          onUpdateStatus={onUpdateRecordStatus}
          onDeleteRecord={onDeleteRecord}
        />
      </div>
    </div>
  );
}
