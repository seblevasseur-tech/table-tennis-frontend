import { Component, computed, input, output } from '@angular/core';
import {
  CHART_PALETTE,
  StatBucket,
  StatMetric,
  formatCompactNumber,
  formatStatMetricValue,
} from '../../core/models/stats.models';

interface DonutSegment {
  bucket: StatBucket;
  color: string;
  dashArray: string;
  dashOffset: number;
}

@Component({
  selector: 'app-donut-chart',
  standalone: true,
  template: `
    @if (buckets().length === 0) {
      <div class="chart-empty">Aucune donnée disponible pour ces filtres.</div>
    } @else {
      <div class="donut-wrap">
        <div class="svg-box">
          <svg viewBox="0 0 180 180" class="donut-svg" role="img" aria-label="Diagramme circulaire">
            <circle cx="90" cy="90" r="66" fill="none" stroke="rgba(15, 23, 42, 0.07)" stroke-width="24" />
            @for (seg of segments(); track seg.bucket.key) {
              <circle
                cx="90"
                cy="90"
                r="66"
                fill="none"
                [attr.stroke]="seg.color"
                [attr.stroke-width]="selectedKey() === seg.bucket.key ? 29 : 24"
                [attr.stroke-dasharray]="seg.dashArray"
                [attr.stroke-dashoffset]="seg.dashOffset"
                transform="rotate(-90 90 90)"
                class="donut-slice"
                [class.dimmed]="selectedKey() !== null && selectedKey() !== seg.bucket.key"
                (click)="selectBucket.emit(seg.bucket)" />
            }
          </svg>
          <div class="center-label">
            <strong class="center-val">{{ centerValue() }}</strong>
            <span class="center-sub">{{ centerCaption() }}</span>
          </div>
        </div>

        <!-- Légende mobile en grille 2 colonnes SOUS le donut -->
        <div class="legend-grid">
          @for (seg of segments(); track seg.bucket.key) {
            <button
              type="button"
              class="legend-item"
              [class.selected]="selectedKey() === seg.bucket.key"
              (click)="selectBucket.emit(seg.bucket)">
              <span class="legend-dot" [style.background]="seg.color"></span>
              <span class="legend-text">
                <span class="legend-name">{{ seg.bucket.label }}</span>
                <span class="legend-meta">
                  <strong>{{ formatVal(seg.bucket) }}</strong>
                  · {{ formatPct(seg.bucket.percentage) }}
                </span>
              </span>
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .donut-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }
    .svg-box {
      position: relative;
      width: 176px;
      height: 176px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .donut-svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .donut-slice {
      cursor: pointer;
      transition: stroke-width 0.16s ease, opacity 0.16s ease;
    }
    .donut-slice.dimmed {
      opacity: 0.45;
    }
    .center-label {
      position: absolute;
      inset: 0;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 0 28px;
    }
    .center-val {
      font-size: 20px;
      font-weight: 900;
      color: var(--text);
      line-height: 1.1;
    }
    .center-sub {
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
      margin-top: 2px;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .legend-grid {
      width: 100%;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }
    .legend-item {
      min-height: 44px;
      text-align: left;
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 6px 8px;
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }
    .legend-item.selected {
      background: #eff6ff;
      border-color: var(--primary);
      box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.14);
    }
    .legend-dot {
      width: 10px;
      height: 10px;
      border-radius: 999px;
      flex-shrink: 0;
    }
    .legend-text {
      display: flex;
      flex-direction: column;
      min-width: 0;
      gap: 1px;
    }
    .legend-name {
      font-size: 12px;
      font-weight: 700;
      color: var(--text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .legend-meta {
      font-size: 11px;
      color: var(--text-muted);
    }
    .legend-meta strong {
      color: var(--text);
      font-weight: 800;
    }
    .chart-empty {
      text-align: center;
      padding: 20px 12px;
      color: var(--text-muted);
      font-size: 13px;
    }
  `],
})
export class DonutChartComponent {
  readonly buckets = input.required<StatBucket[]>();
  readonly metric = input<StatMetric>('COUNT');
  readonly totalMatching = input<number>(0);
  readonly selectedKey = input<string | null>(null);
  readonly selectBucket = output<StatBucket>();

  private readonly circumference = 2 * Math.PI * 66;

  readonly segments = computed<DonutSegment[]>(() => {
    const list = this.buckets();
    const sum = list.reduce((acc, b) => acc + Math.max(0, b.metricValue), 0);
    if (sum <= 0) return [];

    let offset = 0;
    return list.map((bucket, idx) => {
      const fraction = Math.max(0, bucket.metricValue) / sum;
      const segLen = fraction * this.circumference;
      const gap = list.length > 1 ? Math.min(2.2, segLen * 0.18) : 0;
      const dashLen = Math.max(0, segLen - gap);
      const color = bucket.isOther
        ? CHART_PALETTE[CHART_PALETTE.length - 1]
        : CHART_PALETTE[idx % (CHART_PALETTE.length - 1)];
      const seg: DonutSegment = {
        bucket,
        color,
        dashArray: `${dashLen} ${this.circumference - dashLen}`,
        dashOffset: -offset,
      };
      offset += segLen;
      return seg;
    });
  });

  readonly selectedBucket = computed(() => {
    const key = this.selectedKey();
    if (!key) return null;
    return this.buckets().find((b) => b.key === key) ?? null;
  });

  readonly centerValue = computed(() => {
    const sel = this.selectedBucket();
    if (sel) {
      return formatStatMetricValue(sel, this.metric());
    }
    if (this.metric() === 'ESTIMATED_SALES') {
      const total = this.buckets().reduce((acc, b) => acc + b.totalEstimatedSales, 0);
      return formatCompactNumber(total);
    }
    return this.totalMatching().toLocaleString('fr-FR');
  });

  readonly centerCaption = computed(() => {
    const sel = this.selectedBucket();
    if (sel) return sel.label;
    if (this.metric() === 'ESTIMATED_SALES') return 'ventes est.';
    return 'modèles';
  });

  formatVal(bucket: StatBucket): string {
    return formatStatMetricValue(bucket, this.metric());
  }

  formatPct(pct: number): string {
    return `${pct.toFixed(pct >= 10 || Number.isInteger(pct) ? 0 : 1).replace('.', ',')}%`;
  }
}
