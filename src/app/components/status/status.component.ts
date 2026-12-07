import { Component, input, output } from '@angular/core';

/** Shared loading / empty / error placeholder. */
@Component({
  selector: 'app-status',
  template: `
    @switch (kind()) {
      @case ('loading') {
        <div class="status" role="status"><span class="spinner" aria-hidden="true"></span>{{ text() || 'Loading…' }}</div>
      }
      @case ('error') {
        <div class="status status-error" role="alert">
          <p>{{ text() || 'Something went wrong while contacting the exercise database.' }}</p>
          <button type="button" class="btn-secondary" (click)="retry.emit()">Try again</button>
        </div>
      }
      @default {
        <div class="status status-empty"><p>{{ text() }}</p><ng-content /></div>
      }
    }
  `,
})
export class StatusComponent {
  kind = input<'loading' | 'error' | 'empty'>('loading');
  text = input('');
  retry = output<void>();
}
