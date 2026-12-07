import { Component, inject } from '@angular/core';
import { SettingsService } from '../../services/settings.service';

/** lb / kg switch. Re-used on the Today and History pages. */
@Component({
  selector: 'app-unit-toggle',
  template: `
    <div class="segmented" role="group" aria-label="Weight unit">
      <button type="button" [class.active]="settings.unit() === 'lb'" [attr.aria-pressed]="settings.unit() === 'lb'"
              (click)="settings.setUnit('lb')">lb</button>
      <button type="button" [class.active]="settings.unit() === 'kg'" [attr.aria-pressed]="settings.unit() === 'kg'"
              (click)="settings.setUnit('kg')">kg</button>
    </div>
  `,
})
export class UnitToggleComponent {
  settings = inject(SettingsService);
}
