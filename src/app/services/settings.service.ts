import { Injectable, signal } from '@angular/core';
import { WeightUnit } from '../models';

const UNIT_KEY = 'liftplan.unit';

/** User preferences that persist across visits. */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly unit = signal<WeightUnit>(this.loadUnit());

  setUnit(unit: WeightUnit): void {
    this.unit.set(unit);
    try { localStorage.setItem(UNIT_KEY, unit); } catch { /* ignore */ }
  }

  private loadUnit(): WeightUnit {
    try { return localStorage.getItem(UNIT_KEY) === 'kg' ? 'kg' : 'lb'; } catch { return 'lb'; }
  }
}
