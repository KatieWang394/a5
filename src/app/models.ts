// ---------- Data coming from the wger API (normalized) ----------

export interface Muscle {
  id: number;
  name: string;
  isFront?: boolean;
  imageMain?: string;      // wger SVG overlay highlighting this muscle (primary color)
  imageSecondary?: string; // same overlay in the secondary color
}

export interface Equipment {
  id: number;
  name: string;
}

export interface Category {
  id: number;
  name: string;
}

export interface ExerciseImage {
  url: string;
  isMain: boolean;
}

/** One exercise, already reduced to its English translation. */
export interface Exercise {
  id: number;
  name: string;
  description: string; // HTML from wger
  category: Category;
  muscles: Muscle[];
  musclesSecondary: Muscle[];
  equipment: Equipment[];
  images: ExerciseImage[];
}

// ---------- Plan the user builds / generates ----------

export type Goal = 'hypertrophy' | 'strength' | 'fatloss';
export type SplitType = 'fullbody' | 'upperlower' | 'ppl';

export interface PlanExercise {
  uid: string;          // unique inside the plan
  exerciseId: number;
  name: string;
  imageUrl?: string;
  targetMuscleId: number; // the "slot" this exercise fills; used for swapping
  muscles: Muscle[];
  sets: number;
  reps: string;          // e.g. "8-12"
  note?: string;
}

export interface PlanDay {
  id: string;
  title: string;         // e.g. "Day 1 · Push"
  muscleIds: number[];   // muscles this day is meant to train
  exercises: PlanExercise[];
}

export interface Plan {
  name: string;
  goal: Goal;
  split: SplitType;
  daysPerWeek: number;
  equipmentIds: number[];
  focusAreas: string[];
  createdAt: string;
  days: PlanDay[];
}

export interface GeneratorInput {
  goal: Goal;
  daysPerWeek: number;
  equipmentIds: number[];
  focusAreas: string[];
}
