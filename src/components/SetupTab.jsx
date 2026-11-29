import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { APP_NAME } from '../config';
import SubjectsTab from './SubjectsTab';
import SemesterTab from './SemesterTab';
import TimetableTab from './TimetableTab';
import HolidaysTab from './HolidaysTab';
import BackupTab from './BackupTab';
import { Button, Card, PillTabs } from './ui';

const SUB_TABS = [
  { id: 'subjects', label: 'Subjects' },
  { id: 'semester', label: 'Semester' },
  { id: 'timetable', label: 'Timetable' },
  { id: 'holidays', label: 'Days off' },
  { id: 'backup', label: 'Backup' },
];

export default function SetupTab({
  activeSubTab,
  onChangeSubTab,
  appState,
  holidays,
  target,
  isStandalone,
  isOnline,
  installHelper,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onChangeSemester,
  onChangeTarget,
  onAddSlot,
  onDeleteSlot,
  onAddHoliday,
  onDeleteHoliday,
  onRestoreBackup,
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="mx-auto max-w-[480px] space-y-6 px-4 pt-4">
      <header className={isStandalone ? 'safe-area-top' : ''}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-extrabold tracking-wider text-muted uppercase">
            {APP_NAME}
          </span>
          {!isOnline && (
            <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted">
              Offline mode
            </span>
          )}
        </div>
        <h1 className="font-display mt-3 text-display-md font-extrabold text-ink">Setup</h1>
        <p className="mt-1 text-sm font-normal text-muted">
          Subjects, dates, weekly schedule, days off, and backups.
        </p>
      </header>

      {!installHelper.isStandalone && installHelper.canPrompt && (
        <Card className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">Install app</p>
            <p className="text-xs font-normal text-muted">
              Add to your home screen for offline use.
            </p>
          </div>
          <Button variant="secondary" onClick={installHelper.promptInstall}>
            Install
          </Button>
        </Card>
      )}

      {!installHelper.isStandalone && !installHelper.canPrompt && installHelper.isIos && (
        <Card className="p-4">
          <p className="text-sm font-semibold text-ink">Install on iPhone or iPad</p>
          <p className="mt-1 text-xs font-normal text-muted">
            Tap Share, then Add to Home Screen.
          </p>
        </Card>
      )}

      <PillTabs
        tabs={SUB_TABS}
        activeId={activeSubTab}
        onChange={onChangeSubTab}
        ariaLabel="Setup sections"
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeSubTab}
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
        >
          {activeSubTab === 'subjects' && (
            <SubjectsTab
              subjects={appState.subjects}
              onAddSubject={onAddSubject}
              onUpdateSubject={onUpdateSubject}
              onDeleteSubject={onDeleteSubject}
            />
          )}

          {activeSubTab === 'semester' && (
            <SemesterTab
              semester={appState.semester}
              target={target}
              onChangeSemester={onChangeSemester}
              onChangeTarget={onChangeTarget}
            />
          )}

          {activeSubTab === 'timetable' && (
            <TimetableTab
              subjects={appState.subjects}
              timetable={appState.timetable}
              onAddSlot={onAddSlot}
              onDeleteSlot={onDeleteSlot}
              onGoToSubjects={() => onChangeSubTab('subjects')}
            />
          )}

          {activeSubTab === 'holidays' && (
            <HolidaysTab
              holidays={holidays}
              onAddHoliday={onAddHoliday}
              onDeleteHoliday={onDeleteHoliday}
            />
          )}

          {activeSubTab === 'backup' && (
            <BackupTab appState={appState} onRestore={onRestoreBackup} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
