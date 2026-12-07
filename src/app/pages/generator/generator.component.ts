import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Goal, Plan, PlanExercise } from '../../models';
import { GeneratorService } from '../../services/generator.service';
import { PlanService } from '../../services/plan.service';
import { WorkoutService } from '../../services/workout.service';
import { ToastService } from '../../services/toast.service';
import {
  EQUIPMENT_LABEL, FOCUS_AREAS, GOAL_LABEL, MUSCLE_LABEL, SELECTABLE_EQUIPMENT, SPLIT_LABEL, splitFor,
} from '../../training-rules';
import { PlanDayComponent } from '../../components/plan-day/plan-day.component';
import { StatusComponent } from '../../components/status/status.component';

@Component({
  selector: 'app-generator',
  imports: [FormsModule, RouterLink, PlanDayComponent, StatusComponent],
  templateUrl: './generator.component.html',
})
export class GeneratorComponent {
  private generator = inject(GeneratorService);
  planService = inject(PlanService);
  workout = inject(WorkoutService);
  private toast = inject(ToastService);
  private router = inject(Router);

  readonly goals = Object.entries(GOAL_LABEL) as [Goal, string][];
  readonly dayOptions = [2, 3, 4, 5, 6];
  readonly equipmentOptions = SELECTABLE_EQUIPMENT.map(id => ({ id, name: EQUIPMENT_LABEL[id] }));
  readonly focusOptions = FOCUS_AREAS;
  readonly splitLabel = SPLIT_LABEL;
  readonly splitFor = splitFor;

  // Form state
  goal: Goal = 'hypertrophy';
  daysPerWeek = 4;
  equipment = new Set<number>([1, 3, 8]);
  focus = new Set<string>();

  // Result state
  status = signal<'idle' | 'loading' | 'error' | 'done'>('idle');
  result = signal<Plan | null>(null);
  warning = signal('');

  toggleEquipment(id: number): void {
    this.equipment.has(id) ? this.equipment.delete(id) : this.equipment.add(id);
  }

  toggleFocus(key: string, input: HTMLInputElement): void {
    if (this.focus.has(key)) {
      this.focus.delete(key);
    } else if (this.focus.size < 2) {
      this.focus.add(key);
    } else {
      input.checked = false;
      this.toast.show('You can pick up to 2 focus areas');
    }
  }

  async generate(): Promise<void> {
    this.status.set('loading');
    this.warning.set('');
    try {
      const { plan, emptyMuscleIds } = await firstValueFrom(this.generator.generate({
        goal: this.goal,
        daysPerWeek: this.daysPerWeek,
        equipmentIds: [...this.equipment],
        focusAreas: [...this.focus],
      }));
      this.result.set(plan);
      this.status.set('done');
      if (emptyMuscleIds.length) {
        this.warning.set(
          `No exercises matched your equipment for: ${emptyMuscleIds.map(id => MUSCLE_LABEL[id]).join(', ')}. ` +
          `Try selecting more equipment.`,
        );
      }
      this.toast.show(`Plan generated: ${plan.days.length} training days`);
    } catch {
      this.status.set('error');
    }
  }

  async swap(dayId: string, ex: PlanExercise): Promise<void> {
    const plan = this.result();
    if (!plan) return;
    const day = plan.days.find(d => d.id === dayId)!;
    const alternatives = await firstValueFrom(this.generator.alternatives(
      ex.targetMuscleId, plan.equipmentIds, day.exercises.map(e => e.exerciseId),
    ));
    if (!alternatives.length) {
      this.toast.show(`No other ${MUSCLE_LABEL[ex.targetMuscleId] ?? ''} exercises for your equipment`);
      return;
    }
    // Pick from the top five candidates and recalculate sets and reps for the preview.
    const next = alternatives[Math.floor(Math.random() * Math.min(5, alternatives.length))];
    const replacement = { ...this.generator.toPlanExercise(next, ex.targetMuscleId, plan.goal), uid: ex.uid };
    const copy = structuredClone(plan);
    const d = copy.days.find(x => x.id === dayId)!;
    d.exercises = d.exercises.map(e => (e.uid === ex.uid ? replacement : e));
    this.result.set(copy);
    this.toast.show(`Swapped ${ex.name} for ${next.name}`);
  }

  save(): void {
    const plan = this.result();
    if (!plan) return;
    if (this.planService.plan() && !confirm('Replace your current plan with this one?')) return;
    this.planService.save(plan);
    this.toast.show('Plan saved');
    this.router.navigateByUrl('/plan');
  }
}
