import { Component, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PlanService } from '../../services/plan.service';
import { WorkoutService } from '../../services/workout.service';

interface NavItem { path: string; label: string; icon: string; exact?: boolean; }

/**
 * Desktop/tablet: navigation links in the top bar.
 * Phone: the top bar only shows the brand, and navigation moves to an
 * iOS-style bottom tab bar (within thumb reach when holding the phone one-handed).
 */
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, NgTemplateOutlet],
  template: `
    <a class="skip-link" href="#main">Skip to main content</a>
    <header class="site-header">
      <div class="container nav-bar">
        <a routerLink="/" class="brand">LiftPlan</a>

        <nav class="top-nav" aria-label="Main">
          <ul class="nav-links">
            @for (item of items; track item.path) {
              <li>
                <a [routerLink]="item.path" routerLinkActive="active" ariaCurrentWhenActive="page"
                   [routerLinkActiveOptions]="{ exact: !!item.exact }">
                  {{ item.label }}
                  <ng-container *ngTemplateOutlet="extras; context: { $implicit: item.path }" />
                </a>
              </li>
            }
          </ul>
        </nav>
      </div>
    </header>

    <nav class="tab-bar" aria-label="Main">
      <ul>
        @for (item of items; track item.path) {
          <li>
            <a [routerLink]="item.path" routerLinkActive="active" ariaCurrentWhenActive="page"
               [routerLinkActiveOptions]="{ exact: !!item.exact }">
              <span class="tab-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
                     stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path [attr.d]="item.icon" />
                </svg>
                <ng-container *ngTemplateOutlet="extras; context: { $implicit: item.path }" />
              </span>
              <span class="tab-label">{{ item.label }}</span>
            </a>
          </li>
        }
      </ul>
    </nav>

    <!-- Badges shared by both navs: plan size and "workout in progress" -->
    <ng-template #extras let-path>
      @if (path === '/plan' && plan.exerciseCount()) {
        <span class="count-badge"><span class="visually-hidden">(</span>{{ plan.exerciseCount() }}<span class="visually-hidden"> exercises)</span></span>
      }
      @if (path === '/today' && workout.draft()) {
        <span class="live-dot"><span class="visually-hidden">(workout in progress)</span></span>
      }
    </ng-template>
  `,
})
export class HeaderComponent {
  plan = inject(PlanService);
  workout = inject(WorkoutService);

  readonly items: NavItem[] = [
    { path: '/', label: 'Generate', exact: true,
      icon: 'M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5' },
    { path: '/exercises', label: 'Exercises',
      icon: 'M6 6v12M3 9v6M18 6v12M21 9v6M6 12h12' },
    { path: '/plan', label: 'My Plan',
      icon: 'M8 4h8M7 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-1M8 11h8M8 15h5' },
    { path: '/today', label: 'Today',
      icon: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2.5M10 2h4' },
    { path: '/history', label: 'History',
      icon: 'M4 4v16h16M7 15l4-4 3 3 5-6' },
  ];
}
