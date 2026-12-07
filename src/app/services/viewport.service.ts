import { Injectable, signal } from '@angular/core';

/** Same breakpoint as the CSS (Bootstrap "md"): below 768px we use the phone layout. */
const PHONE_QUERY = '(max-width: 767.98px)';

@Injectable({ providedIn: 'root' })
export class ViewportService {
  private mql = window.matchMedia(PHONE_QUERY);
  readonly phone = signal(this.mql.matches);

  constructor() {
    this.mql.addEventListener('change', e => this.phone.set(e.matches));
  }
}
