import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PlanDay, PlanExercise } from '../../models';
import { PlanService } from '../../services/plan.service';
import { GeneratorService } from '../../services/generator.service';
import { ToastService } from '../../services/toast.service';
import { GOAL_LABEL, MUSCLE_LABEL, SPLIT_LABEL } from '../../training-rules';
import { ExerciseChange, PlanDayComponent } from '../../components/plan-day/plan-day.component';
import { StatusComponent } from '../../components/status/status.component';

@Component({
  selector: 'app-plan',
  imports: [RouterLink, PlanDayComponent, StatusComponent],
  templateUrl: './plan.component.html',
})
export class PlanComponent {
  planService = inject(PlanService);
  private generator = inject(GeneratorService);
  private toast = inject(ToastService);
  private router = inject(Router);

  readonly goalLabel = GOAL_LABEL;
  readonly splitLabel = SPLIT_LABEL;

  rename(value: string): void {
    const name = value.trim();
    if (name) {
      this.planService.rename(name);
      this.toast.show('Plan renamed');
    }
  }

  change(day: PlanDay, e: ExerciseChange): void {
    this.planService.updateExercise(day.id, e.uid, e.changes);
    this.toast.show('Saved');
  }

  move(day: PlanDay, uid: string, dir: -1 | 1): void {
    this.planService.move(day.id, uid, dir);
    const ex = day.exercises.find(x => x.uid === uid);
    this.toast.show(`${ex?.name ?? 'Exercise'} moved ${dir < 0 ? 'up' : 'down'}`);
  }

  remove(day: PlanDay, ex: PlanExercise): void {
    if (!confirm(`Remove ${ex.name} from ${day.title}?`)) return;
    this.planService.removeExercise(day.id, ex.uid);
    this.toast.show(`${ex.name} removed`);
  }

  async swap(day: PlanDay, ex: PlanExercise): Promise<void> {
    const plan = this.planService.plan()!;
    const options = await firstValueFrom(this.generator.alternatives(
      ex.targetMuscleId, plan.equipmentIds, day.exercises.map(e => e.exerciseId),
    ));
    if (!options.length) {
      this.toast.show(`No other ${MUSCLE_LABEL[ex.targetMuscleId] ?? ''} exercises found`);
      return;
    }
    // Pick from the top five and keep the saved row's sets, reps, and note.
    const next = options[Math.floor(Math.random() * Math.min(5, options.length))];
    this.planService.updateExercise(day.id, ex.uid, {
      exerciseId: next.id, name: next.name, imageUrl: next.images[0]?.url, muscles: next.muscles,
    });
    this.toast.show(`Swapped ${ex.name} for ${next.name}`);
  }

  /** Open the library pre-filtered to this day's main muscle. */
  addTo(day: PlanDay): void {
    const muscle = day.muscleIds[0];
    this.router.navigate(['/exercises'], { queryParams: muscle ? { muscle } : {} });
  }

  clear(): void {
    if (confirm('Delete your whole plan? This cannot be undone.')) {
      this.planService.clear();
      this.toast.show('Plan deleted');
    }
  }
}
