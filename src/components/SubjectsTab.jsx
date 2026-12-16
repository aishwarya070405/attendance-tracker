import { useState } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';
import { createId } from '../constants/defaults';
import { Button, Card, Row, SectionTitle } from './ui';

const EMPTY_FORM = {
  name: '',
  startingAttended: '0',
  startingHeld: '0',
};

export function validateSubjectForm(form, existingSubjects = [], ignoreId = null) {
  const trimmedName = form.name.trim();
  if (!trimmedName) {
    return { error: 'Subject name is required.' };
  }

  const duplicate = existingSubjects.some(
    (s) => s.id !== ignoreId && s.name.trim().toLowerCase() === trimmedName.toLowerCase()
  );
  if (duplicate) {
    return { error: `"${trimmedName}" is already added.` };
  }

  const attended = Number(form.startingAttended);
  const held = Number(form.startingHeld);

  if (
    form.startingAttended === '' ||
    form.startingHeld === '' ||
    !Number.isInteger(attended) ||
    !Number.isInteger(held)
  ) {
    return { error: 'Class counts must be whole numbers.' };
  }

  if (attended < 0 || held < 0) {
    return { error: 'Class counts cannot be negative.' };
  }

  if (attended > held) {
    return { error: 'Attended classes cannot be greater than held classes.' };
  }

  return {
    error: '',
    value: {
      name: trimmedName,
      startingAttended: attended,
      startingHeld: held,
    },
  };
}

const inputClass =
  'mt-2 min-h-[48px] w-full rounded-[16px] border border-border bg-surface px-4 text-base text-ink placeholder:text-muted focus:border-forest focus:outline-none';

export default function SubjectsTab({
  subjects,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  variant = 'full',
  recordCountBySubject = {},
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [editError, setEditError] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  const isWizard = variant === 'wizard';

  const handleAdd = (e) => {
    e.preventDefault();
    const result = validateSubjectForm(form, subjects);
    if (result.error) {
      setFormError(result.error);
      return;
    }

    onAddSubject({
      id: createId(),
      ...result.value,
    });
    setForm(EMPTY_FORM);
    setFormError('');
  };

  const requestDelete = (subject) => {
    const affectedCount = recordCountBySubject[subject.id] ?? 0;
    if (affectedCount > 0) {
      setPendingDelete({ subject, affectedCount });
      return;
    }
    onDeleteSubject(subject.id);
  };

  const startEditing = (subject) => {
    setEditingId(subject.id);
    setEditForm({
      name: subject.name,
      startingAttended: String(subject.startingAttended),
      startingHeld: String(subject.startingHeld),
    });
    setEditError('');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm(EMPTY_FORM);
    setEditError('');
  };

  const handleSaveEdit = (id) => {
    const result = validateSubjectForm(editForm, subjects, id);
    if (result.error) {
      setEditError(result.error);
      return;
    }

    onUpdateSubject(id, result.value);
    cancelEditing();
  };

  if (isWizard) {
    return (
      <div className="space-y-4">
        <form onSubmit={handleAdd} className="space-y-3" noValidate>
          <div className="flex gap-2">
            <input
              id="wizard-subject-name"
              type="text"
              placeholder="e.g. Data Structures"
              aria-label="Subject name"
              value={form.name}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, name: e.target.value }));
                if (formError) setFormError('');
              }}
              className="min-h-[48px] flex-1 rounded-[16px] border border-border bg-surface px-4 text-base text-ink placeholder:text-muted focus:border-forest focus:outline-none"
            />
            <Button type="submit" variant="secondary">
              Add
            </Button>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-[16px] border border-border bg-cream px-4 py-2 text-sm font-semibold text-ink"
            >
              {formError}
            </p>
          )}
        </form>

        {pendingDelete && (
          <div className="space-y-3 rounded-[16px] border border-border bg-cream p-4">
            <p className="text-sm font-semibold text-ink">
              Removing {pendingDelete.subject.name} affects {pendingDelete.affectedCount} marked{' '}
              {pendingDelete.affectedCount === 1 ? 'class' : 'classes'}. Remove it anyway?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  onDeleteSubject(pendingDelete.subject.id);
                  setPendingDelete(null);
                }}
              >
                Remove
              </Button>
              <Button variant="secondary" onClick={() => setPendingDelete(null)}>
                Keep
              </Button>
            </div>
          </div>
        )}

        {subjects.length === 0 ? (
          <p className="text-sm font-normal text-muted">
            Add at least one subject to continue.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {subjects.map((subject) => (
              <span
                key={subject.id}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-cream pl-4 pr-2 text-sm font-semibold text-ink"
              >
                <span>{subject.name}</span>
                <button
                  type="button"
                  onClick={() => requestDelete(subject)}
                  aria-label={`Remove ${subject.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <SectionTitle>Add subject</SectionTitle>
        <p className="mt-1 text-xs font-normal text-muted">
          Include classes attended and held before you started tracking here.
        </p>

        <form onSubmit={handleAdd} className="mt-4 space-y-4" noValidate>
          <div>
            <label htmlFor="subject-name" className="block text-sm font-semibold text-ink">
              Subject name
            </label>
            <input
              id="subject-name"
              type="text"
              placeholder="Data Structures"
              value={form.name}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, name: e.target.value }));
                if (formError) setFormError('');
              }}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="starting-attended" className="block text-sm font-semibold text-ink">
                Attended before tracking
              </label>
              <input
                id="starting-attended"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={form.startingAttended}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, startingAttended: e.target.value }));
                  if (formError) setFormError('');
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="starting-held" className="block text-sm font-semibold text-ink">
                Held before tracking
              </label>
              <input
                id="starting-held"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={form.startingHeld}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, startingHeld: e.target.value }));
                  if (formError) setFormError('');
                }}
                className={inputClass}
              />
            </div>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-[16px] border border-border bg-cream px-4 py-2 text-sm font-semibold text-ink"
            >
              {formError}
            </p>
          )}

          <Button type="submit" variant="primary" className="w-full">
            Add subject
          </Button>
        </form>
      </Card>

      <section className="space-y-3">
        <SectionTitle>Subjects ({subjects.length})</SectionTitle>

        {subjects.length === 0 ? (
          <Card>
            <p className="text-sm font-normal text-muted">No subjects added yet.</p>
          </Card>
        ) : (
          <Card className="p-2">
            <ul className="divide-y divide-border">
              {subjects.map((subject) => {
                const isEditing = editingId === subject.id;
                const pct =
                  subject.startingHeld > 0
                    ? Math.round((subject.startingAttended / subject.startingHeld) * 100)
                    : null;

                return (
                  <li key={subject.id} className="rounded-[16px] px-4 py-1">
                    {isEditing ? (
                      <div className="space-y-3 py-3">
                        <div>
                          <label
                            htmlFor={`edit-name-${subject.id}`}
                            className="block text-xs font-semibold text-muted"
                          >
                            Subject name
                          </label>
                          <input
                            id={`edit-name-${subject.id}`}
                            type="text"
                            value={editForm.name}
                            onChange={(e) => {
                              setEditForm((prev) => ({ ...prev, name: e.target.value }));
                              if (editError) setEditError('');
                            }}
                            className={inputClass}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor={`edit-attended-${subject.id}`}
                              className="block text-xs font-semibold text-muted"
                            >
                              Attended before
                            </label>
                            <input
                              id={`edit-attended-${subject.id}`}
                              type="number"
                              min="0"
                              step="1"
                              inputMode="numeric"
                              value={editForm.startingAttended}
                              onChange={(e) => {
                                setEditForm((prev) => ({
                                  ...prev,
                                  startingAttended: e.target.value,
                                }));
                                if (editError) setEditError('');
                              }}
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`edit-held-${subject.id}`}
                              className="block text-xs font-semibold text-muted"
                            >
                              Held before
                            </label>
                            <input
                              id={`edit-held-${subject.id}`}
                              type="number"
                              min="0"
                              step="1"
                              inputMode="numeric"
                              value={editForm.startingHeld}
                              onChange={(e) => {
                                setEditForm((prev) => ({ ...prev, startingHeld: e.target.value }));
                                if (editError) setEditError('');
                              }}
                              className={inputClass}
                            />
                          </div>
                        </div>

                        {editError && (
                          <p
                            role="alert"
                            className="rounded-[16px] border border-border bg-cream px-4 py-2 text-sm font-semibold text-ink"
                          >
                            {editError}
                          </p>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <Button variant="primary" onClick={() => handleSaveEdit(subject.id)}>
                            Save
                          </Button>
                          <Button variant="secondary" onClick={cancelEditing}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Row>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-base font-semibold text-ink">
                            {subject.name}
                          </p>
                          <p className="mt-1 text-xs font-normal text-muted">
                            Prior: {subject.startingAttended} / {subject.startingHeld}
                            {pct !== null ? ` (${pct}%)` : ''}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditing(subject)}
                            aria-label={`Edit ${subject.name}`}
                            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted hover:bg-cream hover:text-ink"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDelete(subject)}
                            aria-label={`Delete ${subject.name}`}
                            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted hover:bg-cream hover:text-ink"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </Row>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}
