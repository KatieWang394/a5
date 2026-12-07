import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map, shareReplay } from 'rxjs';
import { Category, Equipment, Exercise, Muscle } from '../models';
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from '../training-rules';

const BASE = 'https://wger.de/api/v2';
const ENGLISH = 2;

interface Page<T> { count: number; next: string | null; previous: string | null; results: T[]; }

export interface ExercisePage {
  count: number;
  next: string | null;
  exercises: Exercise[];
}

/**
 * All communication with the public wger REST API.
 * Responses are cached per URL so that navigating back and forth
 * (and the plan generator) does not repeat requests.
 */
@Injectable({ providedIn: 'root' })
export class WgerService {
  private http = inject(HttpClient);
  private cache = new Map<string, Observable<unknown>>();

  private get<T>(url: string, params?: HttpParams): Observable<T> {
    const key = params ? `${url}?${params.toString()}` : url;
    if (!this.cache.has(key)) {
      const req$ = this.http.get<T>(url, { params }).pipe(shareReplay(1));
      this.cache.set(key, req$);
    }
    return this.cache.get(key) as Observable<T>;
  }

  // ---------- Reference lists ----------

  muscles(): Observable<Muscle[]> {
    return this.get<Page<any>>(`${BASE}/muscle/`).pipe(
      map(p => p.results.map(normalizeMuscle).sort((a, b) => a.name.localeCompare(b.name))),
    );
  }

  equipment(): Observable<Equipment[]> {
    return this.get<Page<any>>(`${BASE}/equipment/`).pipe(
      map(p => p.results.map(normalizeEquipment).sort((a, b) => a.name.localeCompare(b.name))),
    );
  }

  categories(): Observable<Category[]> {
    return this.get<Page<any>>(`${BASE}/exercisecategory/`).pipe(
      map(p => p.results.map((c: any) => ({ id: c.id, name: c.name }))
        .sort((a: Category, b: Category) => a.name.localeCompare(b.name))),
    );
  }

  // ---------- Exercises ----------

  /**
   * One page of exercises, optionally filtered by primary muscle and/or category.
   * Pass `nextUrl` (from a previous page) to load more.
   */
  exercises(opts: { muscleId?: number; categoryId?: number; limit?: number; nextUrl?: string | null } = {}): Observable<ExercisePage> {
    let req$: Observable<Page<any>>;
    if (opts.nextUrl) {
      req$ = this.get<Page<any>>(opts.nextUrl);
    } else {
      let params = new HttpParams()
        .set('language', ENGLISH)
        .set('limit', opts.limit ?? 40);
      if (opts.muscleId) params = params.set('muscles', opts.muscleId);
      if (opts.categoryId) params = params.set('category', opts.categoryId);
      req$ = this.get<Page<any>>(`${BASE}/exerciseinfo/`, params);
    }
    return req$.pipe(
      map(p => ({
        count: p.count,
        next: p.next,
        exercises: dedupe(p.results.map(normalizeExercise).filter((e): e is Exercise => e !== null)),
      })),
    );
  }

  /** Fetch the first page (up to 200) for one primary muscle as a pool of candidate exercises. */
  exercisesForMuscle(muscleId: number): Observable<Exercise[]> {
    return this.exercises({ muscleId, limit: 200 }).pipe(map(p => p.exercises));
  }

  exercise(id: number): Observable<Exercise | null> {
    return this.get<any>(`${BASE}/exerciseinfo/${id}/`).pipe(map(normalizeExercise));
  }
}

// ---------- Normalization helpers ----------

export const WGER_HOST = 'https://wger.de';
const abs = (url?: string) => (url ? (url.startsWith('http') ? url : WGER_HOST + url) : undefined);

function normalizeMuscle(m: any): Muscle {
  return {
    id: m.id,
    name: MUSCLE_LABEL[m.id] ?? m.name_en ?? m.name,
    isFront: m.is_front,
    imageMain: abs(m.image_url_main),
    imageSecondary: abs(m.image_url_secondary),
  };
}

function normalizeEquipment(e: any): Equipment {
  return { id: e.id, name: EQUIPMENT_LABEL[e.id] ?? e.name };
}

/** Returns null when the exercise has no English translation. */
function normalizeExercise(raw: any): Exercise | null {
  const en = (raw.translations ?? []).find((t: any) => t.language === ENGLISH);
  if (!en || !en.name?.trim()) return null;
  return {
    id: raw.id,
    name: en.name.trim(),
    description: en.description ?? '',
    category: { id: raw.category?.id, name: raw.category?.name ?? '' },
    muscles: (raw.muscles ?? []).map(normalizeMuscle),
    musclesSecondary: (raw.muscles_secondary ?? []).map(normalizeMuscle),
    equipment: (raw.equipment ?? []).map(normalizeEquipment),
    images: (raw.images ?? [])
      .map((i: any) => ({ url: i.image, isMain: !!i.is_main }))
      .sort((a: any, b: any) => Number(b.isMain) - Number(a.isMain)),
  };
}

/** Community data contains duplicate names; keep the first (prefer one with an image). */
function dedupe(list: Exercise[]): Exercise[] {
  const byName = new Map<string, Exercise>();
  for (const ex of list) {
    const key = ex.name.toLowerCase();
    const existing = byName.get(key);
    if (!existing || (!existing.images.length && ex.images.length)) byName.set(key, ex);
  }
  return [...byName.values()];
}
