import { Component, computed, inject, input, signal, effect, viewChild } from '@angular/core';
import { Location } from '@angular/common';
import { Exercise } from '../../models';
import { WgerService } from '../../services/wger.service';
import { MuscleDiagramComponent } from '../../components/muscle-diagram/muscle-diagram.component';
import { MuscleTagComponent } from '../../components/muscle-tag/muscle-tag.component';
import { ExerciseCardComponent } from '../../components/exercise-card/exercise-card.component';
import { StatusComponent } from '../../components/status/status.component';
import { AddToPlanDialogComponent } from '../../components/add-to-plan-dialog/add-to-plan-dialog.component';
import { ProgressChartComponent } from '../../components/progress-chart/progress-chart.component';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-exercise-detail',
  imports: [MuscleDiagramComponent, MuscleTagComponent, ExerciseCardComponent, StatusComponent, AddToPlanDialogComponent, ProgressChartComponent],
  templateUrl: './exercise-detail.component.html',
})
export class ExerciseDetailComponent {
  private wger = inject(WgerService);
  private location = inject(Location);
  private route = inject(ActivatedRoute);
  private dialog = viewChild.required(AddToPlanDialogComponent);

  /** Bound from the :id route param (withComponentInputBinding). */
  id = input.required<string>();

  exercise = signal<Exercise | null>(null);
  status = signal<'loading' | 'error' | 'notfound' | 'done'>('loading');
  imageIndex = signal(0);
  related = signal<Exercise[]>([]);

  equipmentText = computed(() => {
    const eq = this.exercise()?.equipment ?? [];
    return eq.length ? eq.map(e => e.name).join(', ') : 'Bodyweight only';
  });

  constructor() {
    effect(() => this.load(Number(this.id())));
  }

  load(id: number): void {
    this.status.set('loading');
    this.imageIndex.set(0);
    this.related.set([]);
    this.wger.exercise(id).subscribe({
      next: ex => {
        if (!ex) { this.status.set('notfound'); return; }
        this.exercise.set(ex);
        this.status.set('done');
        this.loadRelated(ex);
        // Links like /exercises/12#progress jump straight to the strength chart.
        if (this.route.snapshot.fragment === 'progress') {
          setTimeout(() => {
            const el = document.getElementById('progress');
            el?.scrollIntoView({ behavior: 'smooth' });
            el?.focus({ preventScroll: true });
          }, 50);
        }
      },
      error: err => this.status.set(err?.status === 404 ? 'notfound' : 'error'),
    });
  }

  /** Second API call: other exercises for the same primary muscle. */
  private loadRelated(ex: Exercise): void {
    const muscle = ex.muscles[0];
    if (!muscle) return;
    this.wger.exercisesForMuscle(muscle.id).subscribe(list =>
      this.related.set(list.filter(e => e.id !== ex.id && e.images.length).slice(0, 8)),
    );
  }

  back(): void {
    this.location.back();
  }

  addToPlan(ex: Exercise): void {
    this.dialog().open(ex);
  }
}
