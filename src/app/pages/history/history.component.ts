import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { LoggedExercise, WorkoutLog } from '../../models';
import { WorkoutService } from '../../services/workout.service';
import { SettingsService } from '../../services/settings.service';
import { ToastService } from '../../services/toast.service';
import { SET_TYPE_LABEL, toDisplay } from '../../units';
import { StatusComponent } from '../../components/status/status.component';
import { UnitToggleComponent } from '../../components/unit-toggle/unit-toggle.component';

@Component({
  selector: 'app-history',
  imports: [RouterLink, DatePipe, StatusComponent, UnitToggleComponent],
  templateUrl: './history.component.html',
})
export class HistoryComponent {
  workout = inject(WorkoutService);
  settings = inject(SettingsService);
  private toast = inject(ToastService);

  readonly setTypeLabel = SET_TYPE_LABEL;

  doneSets(log: WorkoutLog): number {
    return log.exercises.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0);
  }

  /** e.g. "135 × 8, 155 × 6" for the completed sets. */
  summary(ex: LoggedExercise): string {
    const done = ex.sets.filter(s => s.done);
    if (!done.length) return 'Skipped';
    return done.map(s => {
      const w = toDisplay(s.weightLb, this.settings.unit());
      const reps = s.reps ?? '?';
      return w != null ? `${w} × ${reps}` : `${reps} reps`;
    }).join(', ');
  }

  /** Total weight × reps of completed sets, in the current unit. */
  volume(log: WorkoutLog): number {
    const lb = log.exercises.flatMap(e => e.sets)
      .filter(s => s.done && s.weightLb && s.reps)
      .reduce((sum, s) => sum + s.weightLb! * s.reps!, 0);
    return Math.round(toDisplay(lb, this.settings.unit()) ?? 0);
  }

  fatigueLabel(n: number): string {
    return n <= 3 ? 'Fresh' : n <= 6 ? 'Moderate' : n <= 8 ? 'Tired' : 'Exhausted';
  }

  remove(log: WorkoutLog): void {
    if (confirm(`Delete the ${log.dayTitle} workout from ${log.date}?`)) {
      this.workout.deleteLog(log.id);
      this.toast.show('Workout deleted');
    }
  }
}
