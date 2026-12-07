import { Injectable, computed, signal } from '@angular/core';
import { LoggedExercise, LoggedSet, PlanDay, WorkoutDraft, WorkoutLog } from '../models';
import { firstNumber } from '../units';
import { newId } from './plan.service';

const DRAFT_KEY = 'liftplan.workoutDraft.v1';
const LOGS_KEY = 'liftplan.logs.v1';
const WEIGHTS_KEY = 'liftplan.lastWeights.v1';

/**
 * Today's workout (draft) and the list of finished workouts (logs).
 * Both are stored in localStorage as JSON strings.
 * The draft is a COPY of a plan day: editing it never changes the plan.
 */
@Injectable({ providedIn: 'root' })
export class WorkoutService {
  private readonly _draft = signal<WorkoutDraft | null>(read(DRAFT_KEY, null));
  private readonly _logs = signal<WorkoutLog[]>(read(LOGS_KEY, []));
  /** exerciseId → last weight used (lb). */
  private readonly _weights = signal<Record<number, number>>(read(WEIGHTS_KEY, {}));

  readonly draft = this._draft.asReadonly();
  /** Newest first. */
  readonly logs = computed(() =>
    [...this._logs()].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
  );

  readonly progress = computed(() => {
    const sets = this._draft()?.exercises.flatMap(e => e.sets) ?? [];
    return { done: sets.filter(s => s.done).length, total: sets.length };
  });

  // ---------- Draft ----------

  start(day: PlanDay, planName: string): void {
    const exercises: LoggedExercise[] = day.exercises.map(ex => {
      const weightLb = this.lastWeight(ex.exerciseId);
      const reps = firstNumber(ex.reps);
      return {
        exerciseId: ex.exerciseId,
        name: ex.name,
        imageUrl: ex.imageUrl,
        muscles: ex.muscles,
        planNote: ex.note,
        detailed: false,
        sets: Array.from({ length: Math.max(1, ex.sets) }, () => ({
          type: 'working' as const, targetReps: ex.reps, reps, weightLb, done: false,
        })),
      };
    });
    this.setDraft({
      dayId: day.id, dayTitle: day.title, planName, startedAt: new Date().toISOString(), exercises,
    });
  }

  // ---------- Simple mode: one row controls every set ----------

  /** Apply the same change to every set of an exercise (weight, reps or done). */
  updateAll(exIndex: number, changes: Partial<LoggedSet>): void {
    this.mutate(d => d.exercises[exIndex].sets.forEach(s => Object.assign(s, changes)));
    if (changes.weightLb !== undefined) this.rememberWeight(exIndex, changes.weightLb);
  }

  /** Change how many sets a simple-mode exercise has. */
  setCount(exIndex: number, count: number): void {
    const n = Math.min(20, Math.max(1, Math.round(count) || 1));
    this.mutate(d => {
      const sets = d.exercises[exIndex].sets;
      while (sets.length < n) sets.push({ ...sets[0], type: 'working' });
      sets.length = n;
    });
  }

  /** Switch an exercise between one row and per-set rows. */
  setDetailed(exIndex: number, detailed: boolean): void {
    this.mutate(d => {
      const ex = d.exercises[exIndex];
      ex.detailed = detailed;
      if (!detailed) {
        // Collapse: every set takes the values of the first working set.
        const base = ex.sets.find(s => s.type === 'working') ?? ex.sets[0];
        ex.sets = ex.sets.map(() => ({ ...base, type: 'working' }));
      }
    });
  }

  /** True when collapsing to simple mode would lose per-set differences. */
  setsDiffer(exIndex: number): boolean {
    const sets = this._draft()?.exercises[exIndex].sets ?? [];
    return sets.some(s => s.weightLb !== sets[0].weightLb || s.reps !== sets[0].reps || s.type !== 'working');
  }

  discard(): void {
    this.setDraft(null);
  }

  // ---------- Detailed mode: per-set rows ----------

  updateSet(exIndex: number, setIndex: number, changes: Partial<LoggedSet>): void {
    this.mutate(d => Object.assign(d.exercises[exIndex].sets[setIndex], changes));
    if (changes.weightLb !== undefined) this.rememberWeight(exIndex, changes.weightLb);
  }

  addSet(exIndex: number): void {
    this.mutate(d => {
      const sets = d.exercises[exIndex].sets;
      const prev = sets[sets.length - 1];
      sets.push(prev ? { ...prev, done: false } : { type: 'working', targetReps: '', reps: null, weightLb: null, done: false });
    });
  }

  removeSet(exIndex: number, setIndex: number): void {
    this.mutate(d => {
      const sets = d.exercises[exIndex].sets;
      if (sets.length > 1) sets.splice(setIndex, 1);
    });
  }

  /** Turn the draft into a log entry. */
  finish(meta: { date: string; durationMin: number; fatigue: number; notes: string }): WorkoutLog | null {
    const d = this._draft();
    if (!d) return null;
    const log: WorkoutLog = {
      id: newId(),
      date: meta.date,
      dayTitle: d.dayTitle,
      planName: d.planName,
      durationMin: meta.durationMin,
      fatigue: meta.fatigue,
      notes: meta.notes,
      exercises: d.exercises,
      createdAt: new Date().toISOString(),
    };
    this._logs.update(list => [...list, log]);
    write(LOGS_KEY, this._logs());
    this.setDraft(null);
    return log;
  }

  // ---------- Logs ----------

  deleteLog(id: string): void {
    this._logs.update(list => list.filter(l => l.id !== id));
    write(LOGS_KEY, this._logs());
  }

  // ---------- Weight memory ----------

  /** Last weight the user entered for this exercise (any day, any plan), in lb. */
  lastWeight(exerciseId: number): number | null {
    return this._weights()[exerciseId] ?? null;
  }

  private rememberWeight(exIndex: number, weightLb: number | null): void {
    const id = this._draft()?.exercises[exIndex]?.exerciseId;
    if (id == null || weightLb == null) return;
    this._weights.update(w => ({ ...w, [id]: weightLb }));
    write(WEIGHTS_KEY, this._weights());
  }

  // ---------- internals ----------

  private mutate(fn: (d: WorkoutDraft) => void): void {
    const d = this._draft();
    if (!d) return;
    const copy = structuredClone(d);
    fn(copy);
    this.setDraft(copy);
  }

  private setDraft(d: WorkoutDraft | null): void {
    this._draft.set(d);
    d ? write(DRAFT_KEY, d) : localStorage.removeItem(DRAFT_KEY);
  }
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
}
