import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  BladeDetail,
  EquipmentCardMatch,
  EquipmentTargetType,
  RubberDetail,
} from '../../core/models/equipment.models';
import { EquipmentApiService } from '../../core/services/api.service';
import { ShareService } from '../../core/services/share.service';
import { TinderCardComponent } from '../../shared/components/tinder-card.component';

@Component({
  selector: 'app-equipment-detail',
  standalone: true,
  imports: [RouterLink, TinderCardComponent],
  template: `
    <div class="detail-page">
      <header class="detail-topbar">
        @if (fromPlayerSlug(); as playerSlug) {
          <a
            [routerLink]="['/admin']"
            [queryParams]="{ tab: 'players', gender: fromPlayerGender() || undefined, player: playerSlug }"
            class="back-link back-player-btn">
            ← {{ fromPlayerName() ? 'Retour vers ' + fromPlayerName() : 'Retour au joueur' }}
          </a>
        } @else {
          <a routerLink="/discover" class="back-link">← Découvrir</a>
        }
        @if (card(); as c) {
          <button type="button" class="btn-share-top" (click)="shareCurrent()">
            {{ shareStatus() === 'copied' ? '✓ Lien copié' : '📤 Partager' }}
          </button>
        }
      </header>

      @if (loading()) {
        <div class="state-box">Chargement de la fiche...</div>
      } @else if (error()) {
        <div class="error-box">
          <p>{{ error() }}</p>
          <a routerLink="/discover" class="cta-btn">Rechercher sur PingMatch</a>
        </div>
      } @else {
        @if (card(); as c) {
          <app-tinder-card [card]="c" [showMatchBadge]="false" />

          <div class="club-cta">
            <p>Envie de comparer d'autres bois ou revêtements avec des avis fiables ?</p>
            <a routerLink="/discover" class="cta-btn">🔥 Lancer une recherche sur PingMatch</a>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .detail-page {
      max-width: 540px;
      margin: 0 auto;
      padding: 10px 10px calc(var(--nav-height) + 28px);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .detail-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 2px 2px 4px;
    }
    .back-link {
      text-decoration: none;
      color: var(--primary);
      font-weight: 700;
      font-size: 14px;
      min-height: 36px;
      display: inline-flex;
      align-items: center;
    }
    .back-player-btn {
      padding: 0 12px;
      border-radius: 999px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      max-width: 68%;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .btn-share-top {
      min-height: 36px;
      padding: 0 14px;
      border-radius: 999px;
      border: 1px solid #93c5fd;
      background: #eff6ff;
      color: var(--primary);
      font-weight: 700;
      font-size: 13px;
    }
    .state-box,
    .error-box,
    .club-cta {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 18px 14px;
      text-align: center;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .state-box {
      color: var(--text-muted);
      font-size: 14px;
    }
    .error-box p,
    .club-cta p {
      margin: 0;
      font-size: 13.5px;
      color: var(--text-muted);
      line-height: 1.4;
    }
    .cta-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 0 18px;
      border-radius: 12px;
      background: var(--primary);
      color: #fff;
      text-decoration: none;
      font-weight: 700;
      font-size: 14px;
    }
  `],
})
export class EquipmentDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(EquipmentApiService);
  private readonly shareService = inject(ShareService);
  private readonly titleService = inject(Title);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly card = signal<EquipmentCardMatch | null>(null);
  readonly shareStatus = signal<'idle' | 'copied'>('idle');
  readonly fromPlayerSlug = signal<string | null>(null);
  readonly fromPlayerName = signal<string | null>(null);
  readonly fromPlayerGender = signal<string | null>(null);

  private readonly slug = computed(() => this.card()?.blade?.slug ?? this.card()?.rubber?.slug ?? '');
  private readonly brand = computed(() => this.card()?.blade?.brand ?? this.card()?.rubber?.brand ?? '');
  private readonly name = computed(() => this.card()?.blade?.name ?? this.card()?.rubber?.name ?? '');

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((qp) => {
      this.fromPlayerSlug.set(qp.get('fromPlayer'));
      this.fromPlayerName.set(qp.get('fromPlayerName'));
      this.fromPlayerGender.set(qp.get('fromPlayerGender'));
    });

    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug') || '';
      const targetType = (this.route.snapshot.data['targetType'] as EquipmentTargetType) || 'BLADE';
      if (!slug) {
        this.error.set('Fiche introuvable.');
        this.loading.set(false);
        return;
      }
      this.loadEquipment(targetType, slug);
    });
  }

  private loadEquipment(targetType: EquipmentTargetType, slug: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.card.set(null);

    if (targetType === 'BLADE') {
      this.api.getBladeBySlug(slug).subscribe({
        next: (blade: BladeDetail) => {
          this.card.set({
            targetType: 'BLADE',
            blade,
            rubber: null,
            reviews: blade.reviews ?? [],
            matchInfo: { matchPercentage: 0, matchedHighlights: [] },
          });
          this.titleService.setTitle(`${blade.name} — PingMatch`);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Ce bois est introuvable ou a été déplacé.');
          this.loading.set(false);
        },
      });
    } else {
      this.api.getRubberBySlug(slug).subscribe({
        next: (rubber: RubberDetail) => {
          this.card.set({
            targetType: 'RUBBER',
            blade: null,
            rubber,
            reviews: rubber.reviews ?? [],
            matchInfo: { matchPercentage: 0, matchedHighlights: [] },
          });
          this.titleService.setTitle(`${rubber.name} — PingMatch`);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Ce revêtement est introuvable ou a été déplacé.');
          this.loading.set(false);
        },
      });
    }
  }

  async shareCurrent(): Promise<void> {
    const c = this.card();
    if (!c || !this.slug()) return;
    const outcome = await this.shareService.shareEquipment({
      targetType: c.targetType,
      slug: this.slug(),
      brand: this.brand(),
      name: this.name(),
    });
    if (outcome === 'copied') {
      this.shareStatus.set('copied');
      setTimeout(() => this.shareStatus.set('idle'), 2200);
    }
  }
}
