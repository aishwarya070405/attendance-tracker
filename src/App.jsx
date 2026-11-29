import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { CalendarCheck, Compass, SlidersHorizontal, Sprout } from 'lucide-react';
import { useLocalStorage } from './hooks/useLocalStorage';
import { DEFAULT_APP_STATE, STORAGE_KEY } from './constants/defaults';
import { getPendingClasses } from './utils/classes';
import { getAllStats } from './utils/stats';
import { getAllPlans } from './utils/planner';
import TodayTab from './components/TodayTab';
import StatsTab from './components/StatsTab';
import PlanTab from './components/PlanTab';
import SetupTab from './components/SetupTab';

const TABS = [
  { id: 'today', label: 'Today', icon: CalendarCheck },
  { id: 'stats', label: 'Stats', icon: Sprout },
  { id: 'plan', label: 'Plan', icon: Compass },
  { id: 'setup', label: 'Setup', icon: SlidersHorizontal },
];

const INSTALL_DISMISSED_KEY = 'attendance-install-dismissed';

function upsertRecords(existingRecords, incomingRecords) {
  const incomingKeys = new Set(incomingRecords.map((r) => `${r.date}__${r.slotId}`));
  const kept = existingRecords.filter((r) => !incomingKeys.has(`${r.date}__${r.slotId}`));
  return [...kept, ...incomingRecords];
}

function normalizeHolidays(rawHolidays = []) {
  return rawHolidays
    .map((entry) => {
      if (typeof entry === 'string') {
        return {
          id: `legacy-${entry}`,
          start: entry,
          end: entry,
          label: 'Day off',
        };
      }
      if (entry && typeof entry === 'object' && entry.start) {
        return {
          id: entry.id ?? `legacy-${entry.start}`,
          start: entry.start,
          end: entry.end || entry.start,
          label: entry.label || 'Day off',
        };
      }
      return null;
    })
    .filter(Boolean);
}

function checkIsStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function checkIsIosSafari() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIosDevice =
    /iphone|ipad|ipod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
  return isIosDevice && isSafari;
}

function AppContent() {
  const [activeTab, setActiveTab] = useState('today');
  const [setupSubTab, setSetupSubTab] = useState('subjects');
  const [appState, setAppState] = useLocalStorage(STORAGE_KEY, DEFAULT_APP_STATE);
  const [installDismissed, setInstallDismissed] = useLocalStorage(INSTALL_DISMISSED_KEY, false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(checkIsStandalone);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [now, setNow] = useState(() => new Date());
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const refreshNow = () => setNow(new Date());
    const intervalId = setInterval(refreshNow, 60_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshNow();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      navigator.storage.persist().catch(() => {});
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    const displayModeQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayChange = () => setIsStandalone(checkIsStandalone());
    displayModeQuery.addEventListener?.('change', handleDisplayChange);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      displayModeQuery.removeEventListener?.('change', handleDisplayChange);
    };
  }, []);

  const installHelper = {
    isStandalone,
    isIos: checkIsIosSafari(),
    canPrompt: Boolean(deferredPrompt),
    dismissed: Boolean(installDismissed),
    dismiss: () => setInstallDismissed(true),
    promptInstall: async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } finally {
        setDeferredPrompt(null);
      }
    },
  };

  const normalizedHolidays = normalizeHolidays(appState.holidays);
  const effectiveState =
    normalizedHolidays.length === (appState.holidays ?? []).length &&
    (appState.holidays ?? []).every((h) => typeof h === 'object' && h?.id)
      ? appState
      : { ...appState, holidays: normalizedHolidays };

  const pendingClasses = getPendingClasses(effectiveState, now);
  const stats = getAllStats(effectiveState);
  const plans = getAllPlans(effectiveState, now);
  const target = effectiveState.settings?.target ?? 75;

  const goToSetup = (subTab = 'subjects') => {
    setSetupSubTab(subTab);
    setActiveTab('setup');
  };

  const handleAddSubject = (newSubject) => {
    setAppState((prev) => ({
      ...prev,
      subjects: [...prev.subjects, newSubject],
    }));
  };

  const handleUpdateSubject = (id, updatedFields) => {
    setAppState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((subject) =>
        subject.id === id ? { ...subject, ...updatedFields } : subject
      ),
    }));
  };

  const handleDeleteSubject = (id) => {
    setAppState((prev) => {
      const nextTimetable = Object.fromEntries(
        Object.entries(prev.timetable).map(([day, slots]) => [
          day,
          slots.filter((slot) => slot.subjectId !== id),
        ])
      );

      return {
        ...prev,
        subjects: prev.subjects.filter((subject) => subject.id !== id),
        timetable: nextTimetable,
      };
    });
  };

  const handleChangeSemester = (nextSemester) => {
    setAppState((prev) => ({
      ...prev,
      semester: nextSemester,
    }));
  };

  const handleChangeTarget = (nextTarget) => {
    setAppState((prev) => ({
      ...prev,
      settings: {
        ...(prev.settings ?? {}),
        target: nextTarget,
      },
    }));
  };

  const handleAddSlot = (day, newSlot) => {
    setAppState((prev) => {
      const updatedSlots = [...(prev.timetable[day] ?? []), newSlot].sort((a, b) => {
        const startCmp = a.start.localeCompare(b.start);
        return startCmp !== 0 ? startCmp : a.end.localeCompare(b.end);
      });

      return {
        ...prev,
        timetable: {
          ...prev.timetable,
          [day]: updatedSlots,
        },
      };
    });
  };

  const handleDeleteSlot = (day, slotId) => {
    setAppState((prev) => ({
      ...prev,
      timetable: {
        ...prev.timetable,
        [day]: (prev.timetable[day] ?? []).filter((slot) => slot.id !== slotId),
      },
    }));
  };

  const handleAddHoliday = (newHoliday) => {
    setAppState((prev) => ({
      ...prev,
      holidays: [...normalizeHolidays(prev.holidays), newHoliday],
    }));
  };

  const handleDeleteHoliday = (id) => {
    setAppState((prev) => ({
      ...prev,
      holidays: normalizeHolidays(prev.holidays).filter((holiday) => holiday.id !== id),
    }));
  };

  const handleMarkClass = (instance, status) => {
    setAppState((prev) => ({
      ...prev,
      records: upsertRecords(prev.records ?? [], [
        {
          date: instance.date,
          slotId: instance.slotId,
          subjectId: instance.subjectId,
          status,
        },
      ]),
    }));
  };

  const handleMarkDayPresent = (instances) => {
    setAppState((prev) => ({
      ...prev,
      records: upsertRecords(
        prev.records ?? [],
        instances.map((instance) => ({
          date: instance.date,
          slotId: instance.slotId,
          subjectId: instance.subjectId,
          status: 'present',
        }))
      ),
    }));
  };

  const handleUpdateRecordStatus = (record, status) => {
    setAppState((prev) => ({
      ...prev,
      records: upsertRecords(prev.records ?? [], [
        {
          date: record.date,
          slotId: record.slotId,
          subjectId: record.subjectId,
          status,
        },
      ]),
    }));
  };

  const handleDeleteRecord = (record) => {
    setAppState((prev) => ({
      ...prev,
      records: (prev.records ?? []).filter(
        (r) => !(r.date === record.date && r.slotId === record.slotId)
      ),
    }));
  };

  const handleRestoreBackup = (restoredState) => {
    setAppState(restoredState);
  };

  return (
    <div className="safe-main-bottom min-h-dvh bg-cream text-ink">
      <main>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {activeTab === 'today' && (
              <TodayTab
                state={effectiveState}
                pendingClasses={pendingClasses}
                plans={plans}
                now={now}
                isStandalone={isStandalone}
                isOnline={isOnline}
                installHelper={installHelper}
                onMarkClass={handleMarkClass}
                onMarkDayPresent={handleMarkDayPresent}
                onUpdateRecordStatus={handleUpdateRecordStatus}
                onDeleteRecord={handleDeleteRecord}
                onGoToSetup={goToSetup}
              />
            )}

            {activeTab === 'stats' && (
              <StatsTab
                stats={stats}
                pendingCount={pendingClasses.length}
                isStandalone={isStandalone}
                isOnline={isOnline}
                onGoToToday={() => setActiveTab('today')}
                onGoToSetup={goToSetup}
              />
            )}

            {activeTab === 'plan' && (
              <PlanTab
                state={effectiveState}
                plans={plans}
                now={now}
                isStandalone={isStandalone}
                isOnline={isOnline}
                onGoToToday={() => setActiveTab('today')}
                onGoToSetup={goToSetup}
              />
            )}

            {activeTab === 'setup' && (
              <SetupTab
                activeSubTab={setupSubTab}
                onChangeSubTab={setSetupSubTab}
                appState={effectiveState}
                holidays={normalizedHolidays}
                target={target}
                isStandalone={isStandalone}
                isOnline={isOnline}
                installHelper={installHelper}
                onAddSubject={handleAddSubject}
                onUpdateSubject={handleUpdateSubject}
                onDeleteSubject={handleDeleteSubject}
                onChangeSemester={handleChangeSemester}
                onChangeTarget={handleChangeTarget}
                onAddSlot={handleAddSlot}
                onDeleteSlot={handleDeleteSlot}
                onAddHoliday={handleAddHoliday}
                onDeleteHoliday={handleDeleteHoliday}
                onRestoreBackup={handleRestoreBackup}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Floating pill-shaped tab bar */}
      <nav
        aria-label="Primary navigation"
        className="pointer-events-none fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 px-4"
      >
        <div className="pointer-events-auto mx-auto grid max-w-[480px] grid-cols-4 gap-1 rounded-full border border-border bg-surface p-1 shadow-[0_8px_24px_rgba(18,38,27,0.08)]">
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            const showBadge = id === 'today' && pendingClasses.length > 0;
            const badgeText = pendingClasses.length > 99 ? '99+' : pendingClasses.length;

            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-full px-2 py-1 text-xs font-semibold transition-colors ${
                  isActive ? 'bg-forest text-cream' : 'text-muted hover:text-ink'
                }`}
              >
                <span className="relative inline-flex">
                  <Icon className="h-4 w-4" />
                  {showBadge && (
                    <span
                      aria-label={`${pendingClasses.length} pending classes`}
                      className={`absolute -top-2 -right-3 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none font-extrabold ${
                        isActive ? 'bg-cream text-forest' : 'bg-forest text-cream'
                      }`}
                    >
                      {badgeText}
                    </span>
                  )}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppContent />
    </MotionConfig>
  );
}
