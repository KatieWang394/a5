import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlanDay, PlanExercise } from '../../models';
import { ViewportService } from '../../services/viewport.service';
import { MuscleTagComponent } from '../muscle-tag/muscle-tag.component';

export interface ExerciseChange { uid: string; changes: Partial<PlanExercise>; }

/**
 * One training day. Re-used by the generator preview (swap only)
 * and the My Plan page (full editing: default sets/reps, notes, order).
 *
 * On phones the day collapses to a single header row (tap to expand), and on the
 * My Plan page each exercise collapses to a compact row (tap "Edit" for the controls).
 * On larger screens everything is always expanded.
 */
@Component({
  selector: 'app-plan-day',
  imports: [RouterLink, MuscleTagComponent],
  template: `
    <section class="plan-day" [class.collapsed]="!dayOpen()" [attr.aria-labelledby]="'day-' + day().id">
      @if (viewport.phone()) {
        <h3 class="plan-day-title">
          <button type="button" class="day-toggle" [id]="'day-' + day().id"
                  [attr.aria-expanded]="dayOpen()" [attr.aria-controls]="'day-body-' + day().id"
                  (click)="dayOpenState.set(!dayOpen())">
            <span>{{ day().title }}</span>
            <span class="day-toggle-meta">{{ day().exercises.length }} exercises
              <span class="chevron" aria-hidden="true">{{ dayOpen() ? '▴' : '▾' }}</span></span>
          </button>
        </h3>
      } @else {
        <h3 class="plan-day-title" [id]="'day-' + day().id">{{ day().title }}</h3>
      }

      @if (dayOpen()) {
        <div [id]="'day-body-' + day().id">
          @if (!day().exercises.length) {
            <p class="muted">No exercises yet.</p>
          }

          <ol class="plan-list">
            @for (ex of day().exercises; track ex.uid; let i = $index, last = $last) {
              <li class="plan-row" [class.compact]="!exOpen(ex.uid)">
                @if (ex.imageUrl) {
                  <img [src]="ex.imageUrl" alt="" class="thumb" loading="lazy" />
                } @else {
                  <div class="thumb thumb-placeholder" aria-hidden="true"></div>
                }

                <div class="plan-row-main">
                  <a [routerLink]="['/exercises', ex.exerciseId]" class="plan-row-name">{{ ex.name }}</a>

                  @if (!exOpen(ex.uid)) {
                    <!-- Compact phone row on My Plan -->
                    <p class="scheme">{{ schemeText(ex) }} @if (ex.note) { <span aria-label="has note">· 📝</span> }</p>
                  } @else {
                    <div class="tags">
                      @for (m of ex.muscles; track m.id) { <app-muscle-tag [muscle]="m" /> }
                    </div>

                    @if (!editable()) {
                      <p class="scheme">{{ schemeText(ex) }}</p>
                      @if (ex.note) { <p class="plan-note">📝 {{ ex.note }}</p> }
                    } @else {
                      <div class="row-inputs">
                        <label>Sets
                          <input type="number" min="1" max="10" [value]="ex.sets"
                                 (change)="emit(ex, { sets: +$any($event.target).value || 1 })" />
                        </label>
                        <label>Reps
                          <input type="text" [value]="ex.reps"
                                 (change)="emit(ex, { reps: $any($event.target).value })" />
                        </label>
                      </div>

                      <!-- Note: hidden until the user asks for it -->
                      @if (ex.note || noteOpen().has(ex.uid)) {
                        <label class="note-label">Note
                          <textarea rows="2" [value]="ex.note ?? ''" placeholder="e.g. pause at the bottom, use straps"
                                    (change)="emit(ex, { note: $any($event.target).value.trim() || undefined })"></textarea>
                        </label>
                      } @else {
                        <button type="button" class="btn-link" (click)="openNote(ex.uid)">+ Note</button>
                      }
                    }
                  }
                </div>

                @if (editable() && viewport.phone()) {
                  <button type="button" class="edit-toggle" [attr.aria-expanded]="exOpen(ex.uid)"
                          (click)="toggleExercise(ex.uid)" [attr.aria-label]="(exOpen(ex.uid) ? 'Done editing ' : 'Edit ') + ex.name">
                    {{ exOpen(ex.uid) ? 'Done' : 'Edit' }}
                  </button>
                }

                @if (exOpen(ex.uid)) {
                  <div class="row-actions">
                    @if (editable()) {
                      <button type="button" class="icon-btn" [disabled]="i === 0"
                              (click)="moveUp.emit(ex.uid)" [attr.aria-label]="'Move ' + ex.name + ' up'">↑</button>
                      <button type="button" class="icon-btn" [disabled]="last"
                              (click)="moveDown.emit(ex.uid)" [attr.aria-label]="'Move ' + ex.name + ' down'">↓</button>
                    }
                    <button type="button" class="icon-btn" (click)="swap.emit(ex)"
                            [attr.aria-label]="'Swap ' + ex.name + ' for a similar exercise'">⇄</button>
                    @if (editable()) {
                      <button type="button" class="icon-btn danger" (click)="remove.emit(ex)"
                              [attr.aria-label]="'Remove ' + ex.name">✕</button>
                    }
                  </div>
                }
              </li>
            }
          </ol>
          <ng-content />
        </div>
      }
    </section>
  `,
})
export class PlanDayComponent {
  viewport = inject(ViewportService);

  day = input.required<PlanDay>();
  editable = input(false);
  /** Whether the day starts expanded on phones (e.g. only the first day). */
  startOpen = input(true);

  swap = output<PlanExercise>();
  remove = output<PlanExercise>();
  moveUp = output<string>();
  moveDown = output<string>();
  exerciseChange = output<ExerciseChange>();

  /** null = user hasn't toggled yet, so fall back to startOpen. */
  dayOpenState = signal<boolean | null>(null);
  dayOpen = computed(() => !this.viewport.phone() || (this.dayOpenState() ?? this.startOpen()));

  private openExercises = signal(new Set<string>());
  noteOpen = signal(new Set<string>());

  /** Exercise rows are only collapsible on phones, on the editable My Plan page. */
  exOpen(uid: string): boolean {
    return !this.viewport.phone() || !this.editable() || this.openExercises().has(uid);
  }

  toggleExercise(uid: string): void {
    this.openExercises.update(s => {
      const next = new Set(s);
      next.has(uid) ? next.delete(uid) : next.add(uid);
      return next;
    });
  }

  schemeText(ex: PlanExercise): string {
    return `${ex.sets} × ${ex.reps}`;
  }

  emit(ex: PlanExercise, changes: Partial<PlanExercise>): void {
    this.exerciseChange.emit({ uid: ex.uid, changes });
  }

  openNote(uid: string): void {
    this.noteOpen.update(s => new Set(s).add(uid));
  }
}
