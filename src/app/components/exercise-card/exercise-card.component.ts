import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Exercise } from '../../models';
import { MuscleTagComponent } from '../muscle-tag/muscle-tag.component';
import { MuscleDiagramComponent } from '../muscle-diagram/muscle-diagram.component';

/** Re-used in the exercise library, the detail page's "related" row, and swap lists. */
@Component({
  selector: 'app-exercise-card',
  imports: [RouterLink, MuscleTagComponent, MuscleDiagramComponent],
  template: `
    <article class="exercise-card">
      <a [routerLink]="['/exercises', exercise().id]" class="card-link">
        @if (exercise().images[0]; as img) {
          <img [src]="img.url" [alt]="'Demonstration of ' + exercise().name" loading="lazy" />
        } @else {
          <app-muscle-diagram [muscles]="exercise().muscles" [secondary]="exercise().musclesSecondary" />
        }
        <h3 class="card-title">{{ exercise().name }}</h3>
      </a>
      <div class="tags">
        @for (m of exercise().muscles; track m.id) { <app-muscle-tag [muscle]="m" /> }
      </div>
      <p class="equipment">
        {{ equipmentText() }}
      </p>
      @if (actionLabel()) {
        <button type="button" class="btn-action" (click)="action.emit(exercise())"
                [attr.aria-label]="actionLabel() + ': ' + exercise().name">
          {{ actionLabel() }}
        </button>
      }
    </article>
  `,
})
export class ExerciseCardComponent {
  exercise = input.required<Exercise>();
  /** Text of the card's button, e.g. "+ Add to plan". No button if empty. */
  actionLabel = input<string>('');
  action = output<Exercise>();

  equipmentText(): string {
    const eq = this.exercise().equipment;
    return eq.length ? eq.map(e => e.name).join(', ') : 'Bodyweight';
  }
}
