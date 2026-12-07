import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Category, Exercise } from '../../models';
import { WgerService } from '../../services/wger.service';
import { ToastService } from '../../services/toast.service';
import { usable } from '../../services/generator.service';
import { EQUIPMENT_LABEL, SELECTABLE_EQUIPMENT } from '../../training-rules';
import { ExerciseCardComponent } from '../../components/exercise-card/exercise-card.component';
import { StatusComponent } from '../../components/status/status.component';
import { AddToPlanDialogComponent } from '../../components/add-to-plan-dialog/add-to-plan-dialog.component';

/**
 * Filters live in the URL (?muscle=4&category=11&equipment=1,3&q=press),
 * so going to a detail page and back keeps them.
 */
@Component({
  selector: 'app-exercise-list',
  imports: [ExerciseCardComponent, StatusComponent, AddToPlanDialogComponent],
  templateUrl: './exercise-list.component.html',
})
export class ExerciseListComponent {
  private wger = inject(WgerService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);
  private dialog = viewChild.required(AddToPlanDialogComponent);

  muscles = toSignal(this.wger.muscles(), { initialValue: [] });
  categories = toSignal(this.wger.categories(), { initialValue: [] as Category[] });
  readonly equipmentOptions = SELECTABLE_EQUIPMENT.map(id => ({ id, name: EQUIPMENT_LABEL[id] }));

  // Filters (mirrored from URL)
  muscleId = signal<number | null>(null);
  categoryId = signal<number | null>(null);
  equipmentIds = signal<number[]>([]);
  query = signal('');
  photosOnly = signal(false);
  filtersOpen = signal(false);

  // Data
  loaded = signal<Exercise[]>([]);
  next = signal<string | null>(null);
  status = signal<'loading' | 'error' | 'done'>('loading');
  loadingMore = signal(false);

  /** Client-side filters: name search + "only exercises I have equipment for". */
  visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    let list = this.loaded();
    if (this.equipmentIds().length) list = usable(list, this.equipmentIds());
    if (q) list = list.filter(e => e.name.toLowerCase().includes(q));
    if (this.photosOnly()) list = list.filter(e => e.images.length);
    // Exercises with photos first (stable: keeps API order inside each group).
    return [...list].sort((a, b) => Number(!!b.images.length) - Number(!!a.images.length));
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const muscle = Number(params.get('muscle')) || null;
      const category = Number(params.get('category')) || null;
      this.equipmentIds.set((params.get('equipment') ?? '').split(',').map(Number).filter(Boolean));
      this.query.set(params.get('q') ?? '');
      this.photosOnly.set(params.get('photos') === '1');
      if (muscle !== this.muscleId() || category !== this.categoryId() || this.status() !== 'done') {
        this.muscleId.set(muscle);
        this.categoryId.set(category);
        this.load();
      }
    });
  }

  load(): void {
    this.status.set('loading');
    this.wger.exercises({
      muscleId: this.muscleId() ?? undefined,
      categoryId: this.categoryId() ?? undefined,
      limit: this.muscleId() || this.categoryId() ? 200 : 40,
    }).subscribe({
      next: page => {
        this.loaded.set(page.exercises);
        this.next.set(page.next);
        this.status.set('done');
      },
      error: () => this.status.set('error'),
    });
  }

  loadMore(): void {
    const url = this.next();
    if (!url) return;
    this.loadingMore.set(true);
    this.wger.exercises({ nextUrl: url }).subscribe({
      next: page => {
        const before = this.visible().length;
        const ids = new Set(this.loaded().map(e => e.id));
        this.loaded.update(list => [...list, ...page.exercises.filter(e => !ids.has(e.id))]);
        this.next.set(page.next);
        this.loadingMore.set(false);
        this.toast.show(`Loaded ${this.visible().length - before} more exercises`);
      },
      error: () => { this.loadingMore.set(false); this.toast.show('Could not load more exercises'); },
    });
  }

  // ---------- filter updates → URL ----------

  setParam(key: string, value: string | number | null): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { [key]: value || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  toggleEquipment(id: number): void {
    const set = new Set(this.equipmentIds());
    set.has(id) ? set.delete(id) : set.add(id);
    this.setParam('equipment', [...set].join(','));
  }

  clearFilters(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  addToPlan(ex: Exercise): void {
    this.dialog().open(ex);
  }
}
