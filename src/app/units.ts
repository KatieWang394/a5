import { SetType, WeightUnit } from './models';

const LB_PER_KG = 2.20462;

/** Stored weight (lb) → number shown to the user in their unit. */
export function toDisplay(lb: number | null | undefined, unit: WeightUnit): number | null {
  if (lb == null) return null;
  const v = unit === 'kg' ? lb / LB_PER_KG : lb;
  return Math.round(v * 10) / 10;
}

/** Number typed by the user in their unit → stored weight (lb). */
export function fromDisplay(value: string | number | null, unit: WeightUnit): number | null {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  if (!isFinite(n) || n < 0) return null;
  return unit === 'kg' ? n * LB_PER_KG : n;
}

export const SET_TYPE_LABEL: Record<SetType, string> = {
  warmup: 'Warm-up',
  working: 'Working',
  top: 'Top set',
  backoff: 'Back-off',
};

export const SET_TYPES = Object.keys(SET_TYPE_LABEL) as SetType[];

/** "8-12" → 8 (used to pre-fill the reps box). */
export function firstNumber(reps: string): number | null {
  const m = /\d+/.exec(reps ?? '');
  return m ? Number(m[0]) : null;
}

export function todayISO(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
