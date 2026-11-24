import { useEffect, useState } from 'react';
import { BarChart3, BookOpen, CalendarDays, Clock, History, ListChecks } from 'lucide-react';
import { useLocalStorage } from './hooks/useLocalStorage';
import { DEFAULT_APP_STATE, STORAGE_KEY } from './constants/defaults';
import { getPendingClasses } from './utils/classes';
import { getAllStats } from './utils/stats';
import PendingTab from './components/PendingTab';
import StatsTab from './components/StatsTab';
import HistoryTab from './components/HistoryTab';
import SubjectsTab from './components/SubjectsTab';
import SemesterTab from './components/SemesterTab';
import TimetableTab from './components/TimetableTab';

const TABS = [
  { id: 'pending', label: 'Pending', icon: ListChecks },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'history', label: 'History', icon: History },
  { id: 'subjects', label: 'Subjects', icon: BookOpen },
  { id: 'semester', label: 'Semester', icon: CalendarDays },
  { id: 'timetable', label: 'Timetable', icon: Clock },
];

function upsertRecords(existingRecords, incomingRecords) {
  const incomingKeys = new Set(incomingRecords.map((r) => `${r.date}__${r.slotId}`));
  const kept = existingRecords.filter((r) => !incomingKeys.has(`${r.date}__${r.slotId}`));
  return [...kept, ...incomingRecords];
}

export default function App() {
  const [activeTab, setActiveTab] = useState('pending');
  const [appState, setAppState] = useLocalStorage(STORAGE_KEY, DEFAULT_APP_STATE);
  const [now, setNow] = useState(() => new Date());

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

  const pendingClasses = getPendingClasses(appState, now);
  const stats = getAllStats(appState);
  const target = appState.settings?.target ?? 75;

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

  return (
    <div className="min-h-dvh bg-slate-50 pb-24">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3.5">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              Attendance Tracker
            </h1>
            <p className="text-xs text-slate-500">Phase 4 · Stats Dashboard</p>
          </div>
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
            {pendingClasses.length > 0
              ? `${pendingClasses.length} pending`
              : stats.overall.held > 0
                ? `${stats.overall.percentage}% overall`
                : `${appState.subjects.length} ${appState.subjects.length === 1 ? 'subject' : 'subjects'}`}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pt-4">
        {activeTab === 'pending' && (
          <PendingTab
            state={appState}
            pendingClasses={pendingClasses}
            now={now}
            onMarkClass={handleMarkClass}
            onMarkDayPresent={handleMarkDayPresent}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'stats' && (
          <StatsTab
            stats={stats}
            pendingCount={pendingClasses.length}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            subjects={appState.subjects}
            timetable={appState.timetable}
            records={appState.records ?? []}
            now={now}
            onUpdateStatus={handleUpdateRecordStatus}
            onDeleteRecord={handleDeleteRecord}
          />
        )}

        {activeTab === 'subjects' && (
          <SubjectsTab
            subjects={appState.subjects}
            onAddSubject={handleAddSubject}
            onUpdateSubject={handleUpdateSubject}
            onDeleteSubject={handleDeleteSubject}
          />
        )}

        {activeTab === 'semester' && (
          <SemesterTab
            semester={appState.semester}
            target={target}
            onChangeSemester={handleChangeSemester}
            onChangeTarget={handleChangeTarget}
          />
        )}

        {activeTab === 'timetable' && (
          <TimetableTab
            subjects={appState.subjects}
            timetable={appState.timetable}
            onAddSlot={handleAddSlot}
            onDeleteSlot={handleDeleteSlot}
            onGoToSubjects={() => setActiveTab('subjects')}
          />
        )}
      </main>

      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur"
      >
        <div className="mx-auto grid max-w-md grid-cols-6 gap-0.5 px-1 py-1.5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            const showBadge = id === 'pending' && pendingClasses.length > 0;
            const badgeText = pendingClasses.length > 99 ? '99+' : pendingClasses.length;

            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1.5 text-[10px] font-semibold transition ${
                  isActive
                    ? 'bg-green-50 text-green-700'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <span className="relative inline-flex">
                  <Icon className={`h-5 w-5 ${isActive ? 'text-green-600' : ''}`} />
                  {showBadge && (
                    <span
                      aria-label={`${pendingClasses.length} pending classes`}
                      className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-green-600 px-1 text-[10px] leading-none font-bold text-white"
                    >
                      {badgeText}
                    </span>
                  )}
                </span>
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
