import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of } from 'rxjs';
import { Exercise, GeneratorInput, Plan, PlanDay, PlanExercise } from '../models';
import {
  ALWAYS_AVAILABLE_EQUIPMENT, CARDIO_CATEGORY_ID, FOCUS_AREAS, GOAL_LABEL, MAX_EXERCISES_PER_DAY,
  SPLIT_LABEL, isCompound, schemeFor, splitFor, templatesFor,
} from '../training-rules';
import { WgerService } from './wger.service';
import { newId } from './plan.service';

export interface GeneratedPlan {
  plan: Plan;
  /** Muscles for which no exercise matched the user's equipment. */
  emptyMuscleIds: number[];
}

/**
 * Turns the questionnaire answers into a weekly plan:
 * 1. days/week → split (full body / upper-lower / push-pull-legs)
 * 2. one API request per muscle the split needs (run in parallel)
 * 3. filter by the user's equipment, rank, and pick exercises for each day
 */
@Injectable({ providedIn: 'root' })
export class GeneratorService {
  private wger = inject(WgerService);

  generate(input: GeneratorInput): Observable<GeneratedPlan> {
    const templates = templatesFor(input.daysPerWeek);
    const focusMuscles = new Set(
      FOCUS_AREAS.filter(f => input.focusAreas.includes(f.key)).flatMap(f => f.muscleIds),
    );

    // Every muscle any day needs, plus focus muscles.
    const muscleIds = [...new Set([...templates.flatMap(t => t.muscleIds), ...focusMuscles])];

    const requests = Object.fromEntries(
      muscleIds.map(id => [id, this.wger.exercisesForMuscle(id)]),
    ) as Record<number, Observable<Exercise[]>>;

    return forkJoin(requests).pipe(
      map(byMuscle => {
        const pools = new Map<number, Exercise[]>();
        for (const id of muscleIds) {
          pools.set(id, rank(usable(byMuscle[id] ?? [], input.equipmentIds)));
        }

        const usedOverall = new Set<number>();
        const emptyMuscleIds = new Set<number>();

        const days: PlanDay[] = templates.map((t, i) => {
          // Day slots: template muscles + an extra slot for each focus muscle trained that day.
          const dayFocus = [...focusMuscles].filter(m => t.muscleIds.includes(m) || t.name === 'Full Body');
          const slots = [...t.muscleIds, ...dayFocus].slice(0, MAX_EXERCISES_PER_DAY);

          const usedToday = new Set<number>();
          const exercises: PlanExercise[] = [];
          for (const muscleId of slots) {
            const pool = pools.get(muscleId) ?? [];
            const pick =
              pool.find(e => !usedToday.has(e.id) && !usedOverall.has(e.id)) ??
              pool.find(e => !usedToday.has(e.id));
            if (!pick) { emptyMuscleIds.add(muscleId); continue; }
            usedToday.add(pick.id);
            usedOverall.add(pick.id);
            exercises.push(toPlanExercise(pick, muscleId, input.goal));
          }
          // Sort the resulting plan rows using the planned sets and primary muscles.
          exercises.sort((a, b) => Number(compound(b)) - Number(compound(a)));

          return {
            id: newId(),
            title: `Day ${i + 1} · ${t.name}`,
            muscleIds: [...new Set(t.muscleIds)],
            exercises,
          };
        });

        const split = splitFor(input.daysPerWeek);
        const plan: Plan = {
          name: `${SPLIT_LABEL[split]} · ${GOAL_LABEL[input.goal]}`,
          goal: input.goal,
          split,
          daysPerWeek: input.daysPerWeek,
          equipmentIds: input.equipmentIds,
          focusAreas: input.focusAreas,
          createdAt: new Date().toISOString(),
          days,
        };
        return { plan, emptyMuscleIds: [...emptyMuscleIds] };
      }),
    );
  }

  /** Alternatives for one slot: same target muscle, allowed equipment, not already in the day. */
  alternatives(targetMuscleId: number, equipmentIds: number[], excludeIds: number[]): Observable<Exercise[]> {
    if (!targetMuscleId) return of([]);
    return this.wger.exercisesForMuscle(targetMuscleId).pipe(
      map(list => rank(usable(list, equipmentIds)).filter(e => !excludeIds.includes(e.id))),
    );
  }

  toPlanExercise = toPlanExercise;
}

// ---------- helpers ----------

/** Not cardio, and every piece of equipment it needs is available to the user. */
export function usable(list: Exercise[], equipmentIds: number[]): Exercise[] {
  const owned = new Set([...equipmentIds, ...ALWAYS_AVAILABLE_EQUIPMENT]);
  return list.filter(e =>
    e.category.id !== CARDIO_CATEGORY_ID &&
    e.equipment.every(eq => owned.has(eq.id)),
  );
}

/** Favor photos and more involved muscles, with a small random bonus for variety. */
function rank(list: Exercise[]): Exercise[] {
  return list
    .map(e => ({ e, score: (e.images.length ? 10 : 0) + e.muscles.length + e.musclesSecondary.length + Math.random() * 2 }))
    .sort((a, b) => b.score - a.score)
    .map(x => x.e);
}

// This ordering heuristic uses planned sets and primary muscles. The prescription uses both primary and secondary muscle counts instead.
function compound(e: PlanExercise): boolean {
  return e.muscles.length >= 2 || e.sets >= 4;
}

export function toPlanExercise(ex: Exercise, targetMuscleId: number, goal: GeneratorInput['goal']): PlanExercise {
  const scheme = schemeFor(goal, isCompound(ex.muscles.length, ex.musclesSecondary.length));
  return {
    uid: newId(),
    exerciseId: ex.id,
    name: ex.name,
    imageUrl: ex.images[0]?.url,
    targetMuscleId,
    muscles: ex.muscles,
    sets: scheme.sets,
    reps: scheme.reps,
  };
}
