import { APP_NAME } from '../config';
import { DAYS } from '../constants/defaults';
import BackupTab from './BackupTab';
import { Button, Card, Row, SectionTitle } from './ui';

export default function SettingsTab({
  appState,
  isStandalone,
  isOnline,
  installHelper,
  onEditClassroom,
  onRestoreBackup,
}) {
  const totalClassesPerWeek = DAYS.reduce(
    (sum, day) => sum + (appState.timetable?.[day]?.length ?? 0),
    0
  );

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
        <h1 className="font-display mt-3 text-display-md font-extrabold text-ink">Settings</h1>
        <p className="mt-1 text-sm font-normal text-muted">
          Classroom setup, backups, and app options.
        </p>
      </header>

      {/* Classroom summary card */}
      <Card className="space-y-4">
        <SectionTitle>Classroom info</SectionTitle>

        <ul className="divide-y divide-border">
          <li>
            <Row>
              <span className="text-sm font-normal text-muted">Subjects</span>
              <span className="text-sm font-semibold text-ink">
                {appState.subjects.length}
              </span>
            </Row>
          </li>
          <li>
            <Row>
              <span className="text-sm font-normal text-muted">Semester</span>
              <span className="text-sm font-semibold text-ink">
                {appState.semester?.start && appState.semester?.end
                  ? `${appState.semester.start} to ${appState.semester.end}`
                  : 'Not set'}
              </span>
            </Row>
          </li>
          <li>
            <Row>
              <span className="text-sm font-normal text-muted">Classes per week</span>
              <span className="text-sm font-semibold text-ink">{totalClassesPerWeek}</span>
            </Row>
          </li>
        </ul>

        <Button variant="primary" className="w-full" onClick={onEditClassroom}>
          Edit classroom info
        </Button>
      </Card>

      {/* Install helper */}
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

      {/* Backup & Restore */}
      <BackupTab appState={appState} onRestore={onRestoreBackup} />

      {/* About */}
      <p className="pb-4 text-center text-xs font-normal text-muted">
        {APP_NAME} · Stored locally on this device
      </p>
    </div>
  );
}
