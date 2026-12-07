import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './components/header/header.component';
import { FooterComponent } from './components/footer/footer.component';
import { ToastService } from './services/toast.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  template: `
    <app-header />
    <main id="main" class="container" tabindex="-1">
      <router-outlet />
    </main>
    <app-footer />

    <!-- Toast doubles as a polite live region so screen readers announce every status update -->
    <div class="toast-region" role="status" aria-live="polite" aria-atomic="true">
      @if (toast.message()) { <div class="toast-msg">{{ toast.message() }}</div> }
    </div>
  `,
})
export class AppComponent {
  toast = inject(ToastService);
}
