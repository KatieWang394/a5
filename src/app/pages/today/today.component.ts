import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LoggedSet, PlanDay } from '../../models';
import { PlanService } from '../../services/plan.service';
import { WorkoutService } from '../../services/workout.service';
import { SettingsService } from '../../services/settings.service';
import { ToastService } from '../../services/toast.service';
import { SET_TYPES, SET_TYPE_LABEL, fromDisplay, toDisplay, todayISO } from '../../units';
import { MuscleTagComponent } from '../../components/muscle-tag/muscle-tag.component';
import { StatusComponent } from '../../components/status/status.component';
import { UnitToggleComponent } from '../../components/unit-toggle/unit-toggle.component';

@Component({
  selector: 'app-today',
  imports: [FormsModule, RouterLink, MuscleTagComponent, StatusComponent, UnitToggleComponent],
  templateUrl: './today.component.html',
})
export class TodayComponent {
  planService = inject(PlanService);
  workout = inject(WorkoutService);
  settings = inject(SettingsService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private finishDialog = viewChild<ElementRef<HTMLDialogElement>>('finishDlg');

  readonly setTypeLabel = SET_TYPE_LABEL;
  readonly setTypes = SET_TYPES;
  readonly fatigueScale = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  // Finish form
  date = todayISO();
  durationMin = 60;
  fatigue = 6;
  notes = '';

  start(day: PlanDay): void {
    if (!day.exercises.length) {
      this.toast.show(`${day.title} has no exercises yet`);
      return;
    }
    this.workout.start(day, this.planService.plan()?.name ?? 'My Plan');
    this.toast.show(`Started ${day.title}`);
  }

  // ---------- set editing ----------

  weight(set: LoggedSet): number | null {
    return toDisplay(set.weightLb, this.settings.unit());
  }

  setWeight(ex: number, i: number, value: string): void {
    this.workout.updateSet(ex, i, { weightLb: fromDisplay(value, this.settings.unit()) });
  }

  setReps(ex: number, i: number, value: string): void {
    const n = parseInt(value, 10);
    this.workout.updateSet(ex, i, { reps: isFinite(n) ? n : null });
  }

  toggleDone(ex: number, i: number, set: LoggedSet, name: string): void {
    this.workout.updateSet(ex, i, { done: !set.done });
    const p = this.workout.progress();
    if (!set.done) this.toast.show(`${name} set ${i + 1} done · ${p.done} of ${p.total} sets`);
  }

  // ---------- simple mode (one row for all sets) ----------

  setWeightAll(ex: number, value: string): void {
    this.workout.updateAll(ex, { weightLb: fromDisplay(value, this.settings.unit()) });
  }

  setRepsAll(ex: number, value: string): void {
    const n = parseInt(value, 10);
    this.workout.updateAll(ex, { reps: isFinite(n) ? n : null });
  }

  toggleAll(ex: number, count: number, done: boolean, name: string): void {
    this.workout.updateAll(ex, { done: !done });
    if (!done) this.toast.show(`${name}: all ${count} sets done`);
  }

  toggleDetailed(ex: number, detailed: boolean): void {
    if (!detailed && this.workout.setsDiffer(ex) &&
        !confirm('Switch back to one row? All sets will use the first working set\'s weight and reps.')) return;
    this.workout.setDetailed(ex, detailed);
  }

  setsDone(sets: LoggedSet[]): number {
    return sets.filter(s => s.done).length;
  }

  // ---------- finish / discard ----------

  openFinish(): void {
    const d = this.workout.draft();
    if (!d) return;
    if (this.workout.progress().done === 0 && !confirm('No sets are checked yet. Finish anyway?')) return;
    const minutes = Math.round((Date.now() - new Date(d.startedAt).getTime()) / 60000);
    this.date = todayISO();
    this.durationMin = minutes >= 5 && minutes <= 300 ? minutes : 60;
    this.fatigue = 6;
    this.notes = '';
    this.finishDialog()?.nativeElement.showModal();
  }

  saveLog(event: Event): void {
    event.preventDefault();
    const log = this.workout.finish({
      date: this.date || todayISO(),
      durationMin: Math.max(1, Number(this.durationMin) || 1),
      fatigue: Number(this.fatigue),
      notes: this.notes.trim(),
    });
    this.finishDialog()?.nativeElement.close();
    if (log) {
      this.toast.show(`Workout saved to history`);
      this.router.navigateByUrl('/history');
    }
  }

  discard(): void {
    if (confirm('Discard this workout? Nothing will be saved.')) {
      this.workout.discard();
      this.toast.show('Workout discarded');
    }
  }
}
