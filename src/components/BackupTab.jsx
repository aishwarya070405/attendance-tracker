import { useRef, useState } from 'react';
import { createBackupPayload, getBackupFilename, validateBackup } from '../utils/backup';
import { Button, Card, SectionTitle } from './ui';

export default function BackupTab({ appState, onRestore }) {
  const fileInputRef = useRef(null);
  const [pendingRestore, setPendingRestore] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  const handleExport = () => {
    const now = new Date();
    const payload = createBackupPayload(appState, now);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = getBackupFilename(now);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setStatusMessage({
      type: 'success',
      text: `Saved ${getBackupFilename(now)}.`,
    });
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = validateBackup(parsed);

      if (!result.ok) {
        setPendingRestore(null);
        setStatusMessage({
          type: 'error',
          text: result.error || 'Invalid backup file.',
        });
        return;
      }

      setStatusMessage(null);
      setPendingRestore({
        filename: file.name,
        data: result.data,
      });
    } catch {
      setPendingRestore(null);
      setStatusMessage({
        type: 'error',
        text: 'Could not read that file. Choose a valid JSON backup.',
      });
    }
  };

  const confirmRestore = () => {
    if (!pendingRestore) return;
    onRestore(pendingRestore.data);
    setPendingRestore(null);
    setStatusMessage({
      type: 'success',
      text: 'Backup restored.',
    });
  };

  return (
    <div className="space-y-6">
      <p className="text-sm font-normal text-muted">
        Your data lives only on this device. Export a backup now and then.
      </p>

      <Card className="space-y-3">
        <SectionTitle>Export</SectionTitle>
        <p className="text-sm font-normal text-muted">
          Download all subjects, dates, timetable, days off, and records as a JSON file.
        </p>
        <Button variant="primary" className="w-full" onClick={handleExport}>
          Export backup
        </Button>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>Restore</SectionTitle>
        <p className="text-sm font-normal text-muted">
          Select a JSON backup file to restore your data on this device.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Choose backup JSON file"
        />

        <Button
          variant="secondary"
          className="w-full"
          onClick={() => fileInputRef.current?.click()}
        >
          Choose backup file
        </Button>

        {pendingRestore && (
          <div className="space-y-3 rounded-[16px] border border-border bg-cream p-4">
            <p className="text-sm font-semibold text-ink">
              This will replace everything on this device.
            </p>
            <p className="text-xs font-normal text-muted">
              File: {pendingRestore.filename} ({pendingRestore.data.subjects.length} subjects,{' '}
              {pendingRestore.data.records.length} records)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="primary" onClick={confirmRestore}>
                Replace data
              </Button>
              <Button variant="secondary" onClick={() => setPendingRestore(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {statusMessage && (
          <p
            role={statusMessage.type === 'error' ? 'alert' : 'status'}
            className="rounded-[16px] border border-border bg-cream px-4 py-2 text-sm font-semibold text-ink"
          >
            {statusMessage.text}
          </p>
        )}
      </Card>
    </div>
  );
}
