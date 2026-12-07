import { Injectable, signal } from '@angular/core';

/**
 * Short status messages ("Squat added to Day 2").
 * Rendered in an aria-live region in AppComponent, so screen readers announce them too.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly message = signal<string>('');
  private timer?: ReturnType<typeof setTimeout>;

  show(text: string, ms = 3000): void {
    clearTimeout(this.timer);
    // Clear first so repeating the same text is announced again.
    this.message.set('');
    setTimeout(() => this.message.set(text), 50);
    this.timer = setTimeout(() => this.message.set(''), ms);
  }
}
