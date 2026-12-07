import { Component, input } from '@angular/core';
import { Muscle } from '../../models';

/** Pill label for a muscle. Always shows text, so color is never the only cue. */
@Component({
  selector: 'app-muscle-tag',
  template: `<span class="muscle-tag" [class.secondary]="secondary()" [attr.data-muscle]="muscle().id">
    {{ muscle().name }}@if (secondary()) {<span class="visually-hidden"> (secondary)</span>}
  </span>`,
})
export class MuscleTagComponent {
  muscle = input.required<Muscle>();
  secondary = input(false);
}
