import { AfterViewInit, Component, ElementRef, OnDestroy, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import Chart from 'chart.js/auto';
import { WorkoutService } from '../../services/workout.service';
import { SettingsService } from '../../services/settings.service';
import { toDisplay } from '../../units';

interface SessionPoint {
  date: string;
  e1rmLb: number;      // best estimated 1-rep max of the session
  topWeightLb: number; // heaviest completed set
  bestSet: string;     // e.g. "185 × 5" (in lb, formatted later)
  bestWeightLb: number;
  bestReps: number;
}

/** Epley formula: estimated 1-rep max from a set of `reps` at `weight`. */
export function estimate1RM(weight: number, reps: number): number {
  return reps <= 1 ? weight : weight * (1 + reps / 30);
}

/**
 * "My progress" for one exercise, built from the user's workout history.
 * Shows a line chart plus an equivalent data table for screen-reader users.
 */
@Component({
  selector: 'app-progress-chart',
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <section class="progress-section" id="progress" aria-labelledby="progress-title" tabindex="-1">
      <h2 id="progress-title">My progress</h2>

      @if (!points().length) {
        <p class="muted">
          You haven't logged this exercise yet. Do it on the <a routerLink="/today">Today</a> page
          with a weight entered, and your strength curve will appear here.
        </p>
      } @else {
        <div class="progress-stats">
          <div><span class="stat-num">{{ points().length }}</span><span class="stat-label">sessions</span></div>
          <div><span class="stat-num">{{ show(latest()!.e1rmLb) }}</span><span class="stat-label">est. 1RM ({{ unit() }})</span></div>
          <div><span class="stat-num">{{ show(best()!.topWeightLb) }}</span><span class="stat-label">heaviest ({{ unit() }})</span></div>
          @if (points().length > 1) {
            <div>
              <span class="stat-num" [class.up]="change() > 0" [class.down]="change() < 0">
                {{ change() > 0 ? '▲' : change() < 0 ? '▼' : '' }} {{ change() | number: '1.0-1' }}%
              </span>
              <span class="stat-label">since first session</span>
            </div>
          }
        </div>

        @if (points().length === 1) {
          <p class="hint">Log this exercise again to start seeing a trend line.</p>
        }

        <div class="chart-wrap" [hidden]="showTable()">
          <canvas #canvas role="img" [attr.aria-label]="chartSummary()"></canvas>
        </div>

        <button type="button" class="btn-link" (click)="showTable.set(!showTable())" [attr.aria-expanded]="showTable()">
          {{ showTable() ? 'Show chart' : 'Show as table' }}
        </button>

        @if (showTable()) {
          <table class="progress-table">
            <caption>Best set per session ({{ unit() }})</caption>
            <thead><tr><th scope="col">Date</th><th scope="col">Best set</th><th scope="col">Est. 1RM</th><th scope="col">Heaviest</th></tr></thead>
            <tbody>
              @for (p of points(); track p.date + $index) {
                <tr>
                  <th scope="row">{{ p.date | date: 'MMM d, y' }}</th>
                  <td>{{ show(p.bestWeightLb) }} × {{ p.bestReps }}</td>
                  <td>{{ show(p.e1rmLb) }}</td>
                  <td>{{ show(p.topWeightLb) }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
        <p class="hint">Est. 1RM = estimated one-rep max (Epley formula), from your best completed set each session.</p>
      }
    </section>
  `,
})
export class ProgressChartComponent implements AfterViewInit, OnDestroy {
  private workout = inject(WorkoutService);
  private settings = inject(SettingsService);
  private canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  exerciseId = input.required<number>();
  unit = this.settings.unit;
  showTable = signal(false);
  private chart?: Chart;
  private viewReady = signal(false);

  /** One point per logged session that has at least one completed set with a weight. */
  points = computed<SessionPoint[]>(() => {
    const id = this.exerciseId();
    const out: SessionPoint[] = [];
    for (const log of [...this.workout.logs()].reverse()) {          // oldest → newest
      const ex = log.exercises.find(e => e.exerciseId === id);
      const sets = (ex?.sets ?? []).filter(s => s.done && s.weightLb && s.reps);
      if (!sets.length) continue;
      let best = sets[0];
      for (const s of sets) if (estimate1RM(s.weightLb!, s.reps!) > estimate1RM(best.weightLb!, best.reps!)) best = s;
      out.push({
        date: log.date,
        e1rmLb: estimate1RM(best.weightLb!, best.reps!),
        topWeightLb: Math.max(...sets.map(s => s.weightLb!)),
        bestSet: '',
        bestWeightLb: best.weightLb!,
        bestReps: best.reps!,
      });
    }
    return out;
  });

  latest = computed(() => this.points().at(-1));
  best = computed(() => this.points().reduce<SessionPoint | undefined>(
    (b, p) => (!b || p.topWeightLb > b.topWeightLb ? p : b), undefined));
  change = computed(() => {
    const pts = this.points();
    if (pts.length < 2) return 0;
    return ((pts.at(-1)!.e1rmLb - pts[0].e1rmLb) / pts[0].e1rmLb) * 100;
  });

  /** Text alternative for the chart. */
  chartSummary = computed(() => {
    const pts = this.points();
    if (!pts.length) return '';
    const u = this.unit();
    return `Strength chart: ${pts.length} sessions. Estimated one-rep max went from ` +
      `${this.show(pts[0].e1rmLb)} ${u} to ${this.show(pts.at(-1)!.e1rmLb)} ${u}. ` +
      `Use "Show as table" for every data point.`;
  });

  constructor() {
    // Redraw whenever data, unit or visibility changes.
    effect(() => {
      const pts = this.points();
      const unit = this.unit();
      const ready = this.viewReady();
      const canvas = this.canvas()?.nativeElement;
      if (!ready || !canvas || !pts.length) { this.chart?.destroy(); this.chart = undefined; return; }
      this.draw(canvas, pts, unit);
    });
  }

  ngAfterViewInit(): void {
    this.viewReady.set(true);
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  show(lb: number): string {
    const v = toDisplay(lb, this.unit());
    return v == null ? '–' : String(Math.round(v * 10) / 10);
  }

  private draw(canvas: HTMLCanvasElement, pts: SessionPoint[], unit: 'lb' | 'kg'): void {
    const css = getComputedStyle(document.documentElement);
    const primary = css.getPropertyValue('--c-primary').trim() || '#e2531d';
    const ink = css.getPropertyValue('--c-ink').trim() || '#1d1f21';
    const labels = pts.map(p => new Date(p.date + 'T00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
    const e1rm = pts.map(p => toDisplay(p.e1rmLb, unit));
    const top = pts.map(p => toDisplay(p.topWeightLb, unit));

    this.chart?.destroy();
    this.chart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: `Est. 1RM (${unit})`, data: e1rm, borderColor: primary, backgroundColor: primary,
            borderWidth: 3, pointRadius: 5, tension: 0.25 },
          { label: `Heaviest set (${unit})`, data: top, borderColor: ink, backgroundColor: ink,
            borderWidth: 2, borderDash: [6, 4], pointRadius: 4, pointStyle: 'rectRot', tension: 0.25 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : undefined,
        interaction: { mode: 'index', intersect: false },
        scales: { y: { title: { display: true, text: unit } } },
        plugins: { legend: { position: 'bottom' } },
      },
    });
  }
}
