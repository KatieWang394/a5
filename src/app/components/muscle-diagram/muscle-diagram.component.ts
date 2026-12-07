import { Component, computed, input } from '@angular/core';
import { Muscle } from '../../models';
import { WGER_HOST } from '../../services/wger.service';

/**
 * Fallback visual for exercises without a photo: wger's anatomy chart with the
 * worked muscles highlighted (primary = solid, secondary = lighter), stacked as SVG layers.
 */
@Component({
  selector: 'app-muscle-diagram',
  template: `
    <figure class="muscle-diagram" [class.compact]="compact()" role="img" [attr.aria-label]="label()">
      <img [src]="base()" alt="" class="layer" />
      @for (m of secondaryLayers(); track m.id) { <img [src]="m.imageSecondary" alt="" class="layer" /> }
      @for (m of primaryLayers(); track m.id) { <img [src]="m.imageMain" alt="" class="layer" /> }
      @if (!compact()) { <figcaption aria-hidden="true">Muscles worked</figcaption> }
    </figure>
  `,
})
export class MuscleDiagramComponent {
  muscles = input<Muscle[]>([]);
  secondary = input<Muscle[]>([]);
  compact = input(false);

  /** Show the side of the body where the first primary muscle is. */
  private front = computed(() => this.muscles()[0]?.isFront ?? true);
  base = computed(() =>
    `${WGER_HOST}/static/images/muscles/muscular_system_${this.front() ? 'front' : 'back'}.svg`);
  primaryLayers = computed(() => this.muscles().filter(m => m.imageMain && (m.isFront ?? true) === this.front()));
  secondaryLayers = computed(() => this.secondary().filter(m => m.imageSecondary && (m.isFront ?? true) === this.front()));
  label = computed(() => {
    const names = this.muscles().map(m => m.name).join(', ');
    return names ? `Diagram highlighting the muscles worked: ${names}` : 'Muscle diagram';
  });
}
