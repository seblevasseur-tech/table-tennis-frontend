import { Component, computed, input, output } from '@angular/core';
import {
  CHART_PALETTE,
  StatBucket,
  StatMetric,
  formatStatMetricValue,
} from '../../core/models/stats.models';

@Component({
  selector: 'app-horizontal-bar-chart',
  standalone: true,
  template: `
    <div class="bar-chart" role="list" aria-label="Graphique en barres horizontales">
      @for (bucket of buckets(); track bucket.key; let idx = $index) {
        <button
          type="button"
          class="bar-row"
          role="listitem"
          [class.selected]="selectedKey() === bucket.key"
          (click)="selectBucket.emit(bucket)">
          <div class="bar-top">
            <span class="bar-label">
              <span class="dot" [style.background]="colorFor(idx, bucket.isOther)"></span>
              <span class="label-text">{{ bucket.label }}</span>
            </span>
            <span class="bar-values">
              <strong>{{ formatVal(bucket) }}</strong>
              @if (metric() !== 'AVG_RECENT_POPULARITY') {
                <span class="pct">{{ formatPct(bucket.percentage) }}</span>
              } @else {
                <span class="pct">({{ bucket.count }})</span>
              }
              <span class="chevron" aria-hidden="true">›</span>
            </span>
          </div>
          <div class="bar-track">
            <div
              class="bar-fill"
              [style.width.%]="barWidth(bucket)"
              [style.background]="colorFor(idx, bucket.isOther)">
            </div>
          </div>
        </button>
      } @empty {
        <div class="chart-empty">Aucune donnée disponible pour ces filtres.</div>
      }
    </div>
  `,
  styles: [`
    .bar-chart {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .bar-row {
      width: 100%;
      min-height: 46px;
      text-align: left;
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 5px;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .bar-row.selected {
      background: #eff6ff;
      border-color: var(--primary);
      box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.14);
    }
    .bar-row:active {
      background: #e2e8f0;
    }
    .bar-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
    }
    .bar-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      flex: 1;
      font-weight: 700;
      color: var(--text);
    }
    .label-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .dot {
      width: 9px;
      height: 9px;
      border-radius: 999px;
      flex-shrink: 0;
    }
    .bar-values {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex-shrink: 0;
      font-size: 12.5px;
      color: var(--text);
    }
    .bar-values strong {
      font-weight: 800;
    }
    .pct {
      color: var(--text-muted);
      font-weight: 600;
      font-size: 11.5px;
    }
    .chevron {
      color: var(--text-muted);
      font-weight: 800;
      font-size: 15px;
      line-height: 1;
    }
    .bar-track {
      height: 7px;
      width: 100%;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.08);
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      border-radius: 999px;
      min-width: 4px;
      transition: width 0.3s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .chart-empty {
      text-align: center;
      padding: 20px 12px;
      color: var(--text-muted);
      font-size: 13px;
    }
  `],
})
export class HorizontalBarChartComponent {
  readonly buckets = input.required<StatBucket[]>();
  readonly metric = input<StatMetric>('COUNT');
  readonly selectedKey = input<string | null>(null);
  readonly selectBucket = output<StatBucket>();

  private readonly maxMetricValue = computed(() => {
    const list = this.buckets();
    if (this.metric() === 'AVG_RECENT_POPULARITY') return 10;
    let max = 0;
    for (const b of list) {
      if (b.metricValue > max) max = b.metricValue;
    }
    return max > 0 ? max : 1;
  });

  barWidth(bucket: StatBucket): number {
    const max = this.maxMetricValue();
    return Math.min(100, Math.max(2, (bucket.metricValue / max) * 100));
  }

  colorFor(idx: number, isOther: boolean): string {
    if (isOther) return CHART_PALETTE[CHART_PALETTE.length - 1];
    return CHART_PALETTE[idx % (CHART_PALETTE.length - 1)];
  }

  formatVal(bucket: StatBucket): string {
    return formatStatMetricValue(bucket, this.metric());
  }

  formatPct(pct: number): string {
    return `${pct.toFixed(pct >= 10 || Number.isInteger(pct) ? 0 : 1).replace('.', ',')}%`;
  }
}
