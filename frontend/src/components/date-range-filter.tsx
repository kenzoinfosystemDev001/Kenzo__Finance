'use client';

import { useState } from 'react';

export interface DateRange {
  from: string | null;
  to: string | null;
}

type PresetId = 'any' | 'today' | 'last7' | 'last30' | 'thisMonth';
type SelectedId = PresetId | 'custom';

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'any', label: 'Any date' },
  { id: 'today', label: 'Today' },
  { id: 'last7', label: 'Last 7 days' },
  { id: 'last30', label: 'Last 30 days' },
  { id: 'thisMonth', label: 'This month' },
];

/** Local calendar date as YYYY-MM-DD, the format the date inputs and the API use. */
function ymd(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function daysAgo(days: number, from: Date): Date {
  const date = new Date(from);
  date.setDate(date.getDate() - days);
  return date;
}

function rangeFor(id: PresetId, now: Date): DateRange {
  const today = ymd(now);
  switch (id) {
    case 'today':
      return { from: today, to: today };
    case 'last7':
      return { from: ymd(daysAgo(6, now)), to: today };
    case 'last30':
      return { from: ymd(daysAgo(29, now)), to: today };
    case 'thisMonth':
      return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to: today };
    default:
      return { from: null, to: null };
  }
}

/** The preset the dates match, or 'custom' when none does. */
function detect(range: DateRange, presets: PresetId[], now: Date): SelectedId {
  for (const id of presets) {
    const candidate = rangeFor(id, now);
    if (candidate.from === range.from && candidate.to === range.to) return id;
  }
  return 'custom';
}

/**
 * A date range as one dropdown: presets set both dates at once, and "Custom
 * range" shows the From and To fields.
 *
 * Three uses:
 * - URL filters: pass `from`, `to` and `onChange`. The parent writes the URL.
 * - Plain GET forms: pass `names` (field names) and the starting dates. The
 *   component writes hidden fields that the form submits.
 * - Page-controlled: pass `from`, `to` and `onChange` as with URL filters.
 *
 * `allowAny={false}` removes "Any date" for reports that need a range.
 */
export function DateRangeFilter({
  label,
  from,
  to,
  onChange,
  names,
  allowAny = true,
}: {
  /** Visible label before the dropdown, e.g. "Created". */
  label: string;
  from: string | null | undefined;
  to: string | null | undefined;
  /** Makes the component controlled: it shows `from`/`to` and reports changes here. */
  onChange?: (next: DateRange) => void;
  /** Field names for a GET form. Only used when `onChange` is not given. */
  names?: { from: string; to: string };
  allowAny?: boolean;
}) {
  const [inner, setInner] = useState<DateRange>({ from: from ?? null, to: to ?? null });
  const controlled = onChange !== undefined;
  const values: DateRange = controlled ? { from: from ?? null, to: to ?? null } : inner;

  const presets = PRESETS.filter((preset) => allowAny || preset.id !== 'any').map((preset) => preset.id);
  const now = new Date();
  const detected = detect(values, presets, now);
  // Stays on "Custom range" after the user picks it, even while the dates are empty.
  const [showCustom, setShowCustom] = useState(detected === 'custom');
  const selected: SelectedId = showCustom ? 'custom' : detected;

  function update(next: DateRange) {
    if (controlled) onChange?.(next);
    else setInner(next);
  }

  function choose(id: SelectedId) {
    if (id === 'custom') {
      setShowCustom(true);
      return;
    }
    setShowCustom(false);
    update(rangeFor(id, new Date()));
  }

  const idBase = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <div className="filter-range flex flex-wrap items-center gap-2 text-sm text-ink-muted">
      <label htmlFor={`${idBase}-preset`}>{label}</label>
      <select
        id={`${idBase}-preset`}
        value={selected}
        onChange={(event) => choose(event.target.value as SelectedId)}
        className="field-input h-10 w-auto"
      >
        {PRESETS.filter((preset) => allowAny || preset.id !== 'any').map((preset) => (
          <option key={preset.id} value={preset.id}>
            {preset.label}
          </option>
        ))}
        <option value="custom">Custom range</option>
      </select>

      {selected === 'custom' && (
        <>
          <input
            id={`${idBase}-from`}
            type="date"
            aria-label={`${label} from`}
            value={values.from ?? ''}
            max={values.to ?? undefined}
            onChange={(event) => update({ from: event.target.value || null, to: values.to })}
            className="field-input h-10 w-auto"
          />
          <span>to</span>
          <input
            id={`${idBase}-to`}
            type="date"
            aria-label={`${label} to`}
            value={values.to ?? ''}
            min={values.from ?? undefined}
            onChange={(event) => update({ from: values.from, to: event.target.value || null })}
            className="field-input h-10 w-auto"
          />
        </>
      )}

      {names && !controlled && (
        <>
          <input type="hidden" name={names.from} value={values.from ?? ''} />
          <input type="hidden" name={names.to} value={values.to ?? ''} />
        </>
      )}
    </div>
  );
}
