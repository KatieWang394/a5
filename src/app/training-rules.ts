import { Goal, SplitType } from './models';

/**
 * Training knowledge used by the plan generator.
 * Muscle / equipment ids come from https://wger.de/api/v2/muscle/ and /equipment/.
 */

export const MUSCLE = {
  shoulders: 2, biceps: 1, hamstrings: 11, brachialis: 13, calves: 7, glutes: 8,
  lats: 12, obliques: 14, chest: 4, quads: 10, abs: 6, serratus: 3, soleus: 15,
  traps: 9, triceps: 5,
} as const;

/** Friendly names shown in the UI (wger names some muscles in Latin). */
export const MUSCLE_LABEL: Record<number, string> = {
  2: 'Shoulders', 1: 'Biceps', 11: 'Hamstrings', 13: 'Brachialis', 7: 'Calves',
  8: 'Glutes', 12: 'Lats', 14: 'Obliques', 4: 'Chest', 10: 'Quads', 6: 'Abs',
  3: 'Serratus', 15: 'Soleus', 9: 'Traps', 5: 'Triceps',
};

/** Equipment that everyone "has". */
export const ALWAYS_AVAILABLE_EQUIPMENT = [7 /* none (bodyweight) */, 4 /* gym mat */];

export const EQUIPMENT_LABEL: Record<number, string> = {
  1: 'Barbell', 2: 'EZ bar', 3: 'Dumbbells', 4: 'Gym mat', 5: 'Swiss ball',
  6: 'Pull-up bar', 7: 'Bodyweight', 8: 'Bench', 9: 'Incline bench',
  10: 'Kettlebell', 11: 'Resistance band', 12: 'Cable machine',
};

/** Equipment the user can pick in the generator form. */
export const SELECTABLE_EQUIPMENT = [1, 3, 8, 9, 12, 6, 10, 2, 11, 5];

/** Cardio category is excluded from strength plans. */
export const CARDIO_CATEGORY_ID = 15;

/** Focus areas offered in the form → the muscles they mean. */
export const FOCUS_AREAS: { key: string; label: string; muscleIds: number[] }[] = [
  { key: 'chest', label: 'Chest', muscleIds: [MUSCLE.chest] },
  { key: 'back', label: 'Back', muscleIds: [MUSCLE.lats, MUSCLE.traps] },
  { key: 'shoulders', label: 'Shoulders', muscleIds: [MUSCLE.shoulders] },
  { key: 'arms', label: 'Arms', muscleIds: [MUSCLE.biceps, MUSCLE.triceps] },
  { key: 'legs', label: 'Legs', muscleIds: [MUSCLE.quads, MUSCLE.hamstrings] },
  { key: 'glutes', label: 'Glutes', muscleIds: [MUSCLE.glutes] },
  { key: 'core', label: 'Core', muscleIds: [MUSCLE.abs, MUSCLE.obliques] },
];

interface DayTemplate { name: string; muscleIds: number[]; }

const FULL_BODY: DayTemplate = {
  name: 'Full Body',
  muscleIds: [MUSCLE.quads, MUSCLE.chest, MUSCLE.lats, MUSCLE.shoulders, MUSCLE.hamstrings, MUSCLE.abs],
};
const UPPER: DayTemplate = {
  name: 'Upper',
  muscleIds: [MUSCLE.chest, MUSCLE.lats, MUSCLE.shoulders, MUSCLE.biceps, MUSCLE.triceps],
};
const LOWER: DayTemplate = {
  name: 'Lower',
  muscleIds: [MUSCLE.quads, MUSCLE.hamstrings, MUSCLE.glutes, MUSCLE.calves, MUSCLE.abs],
};
const PUSH: DayTemplate = {
  name: 'Push',
  muscleIds: [MUSCLE.chest, MUSCLE.shoulders, MUSCLE.triceps, MUSCLE.chest],
};
const PULL: DayTemplate = {
  name: 'Pull',
  muscleIds: [MUSCLE.lats, MUSCLE.traps, MUSCLE.biceps, MUSCLE.lats],
};
const LEGS: DayTemplate = {
  name: 'Legs',
  muscleIds: [MUSCLE.quads, MUSCLE.hamstrings, MUSCLE.glutes, MUSCLE.calves],
};

/** Days per week → split type. */
export function splitFor(days: number): SplitType {
  if (days <= 3) return 'fullbody';
  if (days === 4) return 'upperlower';
  return 'ppl';
}

export const SPLIT_LABEL: Record<SplitType, string> = {
  fullbody: 'Full Body',
  upperlower: 'Upper / Lower',
  ppl: 'Push / Pull / Legs',
};

/** Days per week → ordered list of day templates. */
export function templatesFor(days: number): DayTemplate[] {
  switch (days) {
    case 2: return [FULL_BODY, FULL_BODY];
    case 3: return [FULL_BODY, FULL_BODY, FULL_BODY];
    case 4: return [UPPER, LOWER, UPPER, LOWER];
    case 5: return [PUSH, PULL, LEGS, UPPER, LOWER];
    default: return [PUSH, PULL, LEGS, PUSH, PULL, LEGS];
  }
}

export const GOAL_LABEL: Record<Goal, string> = {
  hypertrophy: 'Build muscle',
  strength: 'Get stronger',
  fatloss: 'Lose fat',
};

/** Sets/reps by goal. Compound lifts get the main scheme, isolation lifts the accessory one. */
export function schemeFor(goal: Goal, isCompound: boolean): { sets: number; reps: string } {
  switch (goal) {
    case 'strength': return isCompound ? { sets: 5, reps: '5' } : { sets: 3, reps: '8-10' };
    case 'fatloss': return { sets: 3, reps: '12-15' };
    default: return isCompound ? { sets: 4, reps: '6-10' } : { sets: 3, reps: '10-12' };
  }
}

/** wger has no compound flag; approximate it by how many muscles the movement involves. */
export function isCompound(primaryCount: number, secondaryCount: number): boolean {
  return primaryCount + secondaryCount >= 3;
}

export const MAX_EXERCISES_PER_DAY = 7;
