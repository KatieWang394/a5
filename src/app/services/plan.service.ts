import { Injectable, computed, signal } from '@angular/core';
import { Plan, PlanExercise } from '../models';

const STORAGE_KEY = 'liftplan.plan.v1';

/**
 * Holds the user's saved plan and mirrors every change to localStorage
 * as a JSON string, so the plan survives page refreshes.
 */
@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly _plan = signal<Plan | null>(this.load());

  readonly plan = this._plan.asReadonly();
  readonly exerciseCount = computed(
    () => this._plan()?.days.reduce((n, d) => n + d.exercises.length, 0) ?? 0,
  );

  save(plan: Plan): void {
    this._plan.set(structuredClone(plan));
    this.persist();
  }

  clear(): void {
    this._plan.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  rename(name: string): void {
    this.update(p => { p.name = name; });
  }

  addExercise(dayId: string, ex: Omit<PlanExercise, 'uid'>): void {
    this.update(p => {
      p.days.find(d => d.id === dayId)?.exercises.push({ ...ex, uid: newId() });
    });
  }

  removeExercise(dayId: string, uid: string): void {
    this.update(p => {
      const day = p.days.find(d => d.id === dayId);
      if (day) day.exercises = day.exercises.filter(e => e.uid !== uid);
    });
  }

  updateExercise(dayId: string, uid: string, changes: Partial<PlanExercise>): void {
    this.update(p => {
      const ex = p.days.find(d => d.id === dayId)?.exercises.find(e => e.uid === uid);
      if (ex) Object.assign(ex, changes);
    });
  }

  move(dayId: string, uid: string, direction: -1 | 1): void {
    this.update(p => {
      const list = p.days.find(d => d.id === dayId)?.exercises;
      if (!list) return;
      const i = list.findIndex(e => e.uid === uid);
      const j = i + direction;
      if (i < 0 || j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
    });
  }

  /** Create an empty plan (used when the user adds an exercise before generating one). */
  ensurePlan(): Plan {
    if (!this._plan()) {
      this.save({
        name: 'My Plan', goal: 'hypertrophy', split: 'fullbody', daysPerWeek: 3,
        equipmentIds: [], focusAreas: [], createdAt: new Date().toISOString(),
        days: [1, 2, 3].map(n => ({ id: newId(), title: `Day ${n}`, muscleIds: [], exercises: [] })),
      });
    }
    return this._plan()!;
  }

  // ---------- internals ----------

  private update(mutator: (p: Plan) => void): void {
    const current = this._plan();
    if (!current) return;
    const copy = structuredClone(current);
    mutator(copy);
    this._plan.set(copy);
    this.persist();
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._plan()));
    } catch { /* storage full or blocked: keep working in memory */ }
  }

  private load(): Plan | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Plan) : null;
    } catch {
      return null;
    }
  }
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}
