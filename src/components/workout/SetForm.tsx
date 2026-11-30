'use client';

import { useState, type ReactNode } from 'react';
import { SET_TYPES, type FeatureToggles, type SetType } from '@/db/schema';
import {
  SET_TYPE_LABELS,
  extraFieldsLabel,
  parseSetForm,
  setFormFields,
  stepRepsText,
  stepWeightText,
  type SetFormExercise,
  type SetFormValues,
  type SetValues,
} from '@/lib/sets';
import { DISTANCE_INPUT_UNITS, type DistanceInputUnit, type Units } from '@/lib/units';
import NumberStepper from '@/components/ui/NumberStepper';
import { tickSetLogged } from '@/native/alert';

type Props = {
  exercise: SetFormExercise;
  units: Units;
  features: FeatureToggles;
  initial: SetFormValues;
  onLog: (values: SetValues) => Promise<void>;
  // The set being edited. Hidden inputs keep its values.
  base?: SetValues;
  submitLabel?: string;
  onCancel?: () => void;
};

const inputClass = 'w-full min-w-0 rounded-lg border px-3 py-2';

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm">
      <span>{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

// Inputs for one set, one under the other (decision 042). Which inputs show depends on the exercise's
// load type, its tracked fields and the feature toggles. Weight and reps have − and + next to the input.
// RPE, set type and notes open on tap, so the main inputs stay in view.
export default function SetForm({
  exercise,
  units,
  features,
  initial,
  onLog,
  base,
  submitLabel = 'Log set',
  onCancel,
}: Props) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fields = setFormFields(exercise, features);
  const extras = extraFieldsLabel(fields);
  // Open when the set already has one of these values, so nothing stored is out of sight.
  const [showExtras, setShowExtras] = useState(
    initial.rpe !== '' || initial.notes !== '' || initial.setType !== 'normal',
  );
  const change = (patch: Partial<SetFormValues>) => setForm((current) => ({ ...current, ...patch }));

  return (
    <form
      aria-label={submitLabel}
      className="flex flex-col gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const parsed = parseSetForm(form, exercise, features, units, base);
        if (!parsed.ok) {
          setError(parsed.error);
          return;
        }
        setError(null);
        setSaving(true);
        try {
          await onLog(parsed.values);
          void tickSetLogged();
        } finally {
          setSaving(false);
        }
      }}
    >
      <div className="flex flex-col gap-3">
        {fields.weight && (
          <NumberStepper
            label={`${exercise.loadType === 'bodyweight' ? 'Added weight' : 'Weight'} (${units.weightUnit})`}
            hint={exercise.loadType === 'bodyweight' ? 'Empty = bodyweight only. Negative = assisted.' : undefined}
            inputMode="decimal"
            value={form.weight}
            onChange={(weight) => change({ weight })}
            onStep={(direction) =>
              change({ weight: stepWeightText(form.weight, direction, units.weightUnit, exercise.loadType === 'bodyweight') })
            }
            lessLabel="Less weight"
            moreLabel="More weight"
          />
        )}
        {fields.reps && (
          <NumberStepper
            label="Reps"
            inputMode="numeric"
            value={form.reps}
            onChange={(reps) => change({ reps })}
            onStep={(direction) => change({ reps: stepRepsText(form.reps, direction) })}
            lessLabel="One rep less"
            moreLabel="One rep more"
          />
        )}
        {fields.duration && (
          <Field label="Duration">
            <input
              inputMode="numeric"
              placeholder="1:30"
              value={form.duration}
              onChange={(event) => change({ duration: event.target.value })}
              className={inputClass}
            />
          </Field>
        )}
        {fields.distance && (
          <Field label="Distance">
            <div className="flex min-w-0 gap-2">
              <input
                inputMode="decimal"
                value={form.distance}
                onChange={(event) => change({ distance: event.target.value })}
                className={inputClass}
              />
              <select
                aria-label="Distance unit"
                value={form.distanceUnit}
                onChange={(event) => change({ distanceUnit: event.target.value as DistanceInputUnit })}
                className="shrink-0 rounded-lg border px-2"
              >
                {DISTANCE_INPUT_UNITS[units.distanceUnit].map((unit) => (
                  <option key={unit}>{unit}</option>
                ))}
              </select>
            </div>
          </Field>
        )}
      </div>
      {extras && (
        <button
          type="button"
          aria-expanded={showExtras}
          onClick={() => setShowExtras(!showExtras)}
          className="self-start text-sm text-link"
        >
          {showExtras ? '−' : '+'} {extras}
        </button>
      )}
      {extras && showExtras && (
        <div className="flex flex-col gap-3 rounded-lg border border-dashed bg-surface p-3">
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              {fields.rpe && (
                <Field label="RPE">
                  <input
                    inputMode="decimal"
                    value={form.rpe}
                    onChange={(event) => change({ rpe: event.target.value })}
                    className={inputClass}
                  />
                </Field>
              )}
              {fields.setType && (
                <Field label="Set type">
                  <select
                    value={form.setType}
                    onChange={(event) => change({ setType: event.target.value as SetType })}
                    className={inputClass}
                  >
                    {SET_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {SET_TYPE_LABELS[type]}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
            </div>
            {fields.notes && (
              <Field label="Notes">
                <input value={form.notes} onChange={(event) => change({ notes: event.target.value })} className={inputClass} />
              </Field>
            )}
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 rounded-lg bg-primary px-4 py-2 font-medium text-on-primary disabled:opacity-50"
        >
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-lg border bg-surface px-4 py-2">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
