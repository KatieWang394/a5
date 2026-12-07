import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Exercise } from '../../models';
import { PlanService } from '../../services/plan.service';
import { ToastService } from '../../services/toast.service';
import { toPlanExercise } from '../../services/generator.service';

/**
 * "Add to plan" dialog. Uses the native <dialog> element, which traps focus,
 * closes on Escape, and returns focus to the opening button.
 */
@Component({
  selector: 'app-add-to-plan-dialog',
  imports: [FormsModule],
  template: `
    <dialog #dlg aria-labelledby="add-title" (close)="exercise.set(null)">
      @if (exercise(); as ex) {
        <form method="dialog" (submit)="confirm($event)">
          <h2 id="add-title">Add “{{ ex.name }}”</h2>

          <label for="add-day">Training day</label>
          <select id="add-day" name="day" [(ngModel)]="dayId" required>
            @for (d of plan.plan()?.days ?? []; track d.id) {
              <option [value]="d.id">{{ d.title }}</option>
            }
          </select>

          <div class="row-inputs">
            <label>Sets <input type="number" name="sets" min="1" max="10" [(ngModel)]="sets" /></label>
            <label>Reps <input type="text" name="reps" [(ngModel)]="reps" /></label>
          </div>

          <div class="dialog-actions">
            <button type="button" class="btn-secondary" (click)="dlg.close()">Cancel</button>
            <button type="submit" class="btn-primary">Add</button>
          </div>
        </form>
      }
    </dialog>
  `,
})
export class AddToPlanDialogComponent {
  plan = inject(PlanService);
  private toast = inject(ToastService);
  private dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  exercise = signal<Exercise | null>(null);
  dayId = '';
  sets = 3;
  reps = '8-12';

  open(ex: Exercise): void {
    const p = this.plan.ensurePlan();
    this.exercise.set(ex);
    this.dayId = p.days[0]?.id ?? '';
    this.sets = 3;
    this.reps = '8-12';
    this.dlg().nativeElement.showModal();
  }

  confirm(event: Event): void {
    event.preventDefault();
    const ex = this.exercise();
    if (!ex || !this.dayId) return;
    const base = toPlanExercise(ex, ex.muscles[0]?.id ?? 0, this.plan.plan()?.goal ?? 'hypertrophy');
    const { uid, ...rest } = { ...base, sets: Number(this.sets) || 3, reps: this.reps || '8-12' };
    this.plan.addExercise(this.dayId, rest);
    const dayTitle = this.plan.plan()?.days.find(d => d.id === this.dayId)?.title ?? 'your plan';
    this.toast.show(`${ex.name} added to ${dayTitle}`);
    this.dlg().nativeElement.close();
  }
}
