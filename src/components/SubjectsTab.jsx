import { useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2, Check, X } from 'lucide-react';
import { createId } from '../constants/defaults';

const EMPTY_FORM = {
  name: '',
  startingAttended: '0',
  startingHeld: '0',
};

function validateSubjectForm(form) {
  const trimmedName = form.name.trim();
  if (!trimmedName) {
    return { error: 'Subject name is required.' };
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

export default function SubjectsTab({ subjects, onAddSubject, onUpdateSubject, onDeleteSubject }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [editError, setEditError] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    const result = validateSubjectForm(form);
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
    const result = validateSubjectForm(editForm);
    if (result.error) {
      setEditError(result.error);
      return;
    }

    onUpdateSubject(id, result.value);
    cancelEditing();
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Add a Subject</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Enter any classes already attended and held before you started tracking.
        </p>

        <form onSubmit={handleAdd} className="mt-4 space-y-3" noValidate>
          <div>
            <label htmlFor="subject-name" className="block text-sm font-medium text-slate-700">
              Subject Name
            </label>
            <input
              id="subject-name"
              type="text"
              placeholder="e.g. Data Structures"
              value={form.name}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, name: e.target.value }));
                if (formError) setFormError('');
              }}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="starting-attended" className="block text-sm font-medium text-slate-700">
                Classes attended before I started tracking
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
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="starting-held" className="block text-sm font-medium text-slate-700">
                Classes held before I started tracking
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
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 text-base font-semibold text-white shadow-sm transition hover:bg-green-700 active:scale-[0.99]"
          >
            <Plus className="h-5 w-5" />
            Add Subject
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold tracking-wide text-slate-600 uppercase">
            Your Subjects ({subjects.length})
          </h2>
        </div>

        {subjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <BookOpen className="mx-auto h-9 w-9 text-green-600/60" />
            <p className="mt-2 text-sm font-medium text-slate-700">No subjects added yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Add your courses above to set up your semester timetable.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {subjects.map((subject) => {
              const isEditing = editingId === subject.id;
              const pct =
                subject.startingHeld > 0
                  ? Math.round((subject.startingAttended / subject.startingHeld) * 100)
                  : null;

              return (
                <li
                  key={subject.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor={`edit-name-${subject.id}`}
                          className="block text-xs font-medium text-slate-600"
                        >
                          Subject Name
                        </label>
                        <input
                          id={`edit-name-${subject.id}`}
                          type="text"
                          value={editForm.name}
                          onChange={(e) => {
                            setEditForm((prev) => ({ ...prev, name: e.target.value }));
                            if (editError) setEditError('');
                          }}
                          className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor={`edit-attended-${subject.id}`}
                            className="block text-xs font-medium text-slate-600"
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
                              setEditForm((prev) => ({ ...prev, startingAttended: e.target.value }));
                              if (editError) setEditError('');
                            }}
                            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`edit-held-${subject.id}`}
                            className="block text-xs font-medium text-slate-600"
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
                            className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900 focus:border-green-600 focus:ring-2 focus:ring-green-600/20 focus:outline-none"
                          />
                        </div>
                      </div>

                      {editError && (
                        <p
                          role="alert"
                          className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
                        >
                          {editError}
                        </p>
                      )}

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(subject.id)}
                          className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 text-sm font-semibold text-white transition hover:bg-green-700"
                        >
                          <Check className="h-4 w-4" />
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <X className="h-4 w-4" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-base font-semibold text-slate-900">
                          {subject.name}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                            Prior: {subject.startingAttended} / {subject.startingHeld}
                          </span>
                          {pct !== null && (
                            <span className="rounded-lg bg-green-50 px-2.5 py-1 font-semibold text-green-700">
                              {pct}% baseline
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditing(subject)}
                          aria-label={`Edit ${subject.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-green-300 hover:bg-green-50 hover:text-green-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSubject(subject.id)}
                          aria-label={`Delete ${subject.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
