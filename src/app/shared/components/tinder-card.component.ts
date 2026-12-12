import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  EquipmentCardMatch,
  ReviewDto,
  SimilarityModifier,
  formatAuthorType,
  formatCategory,
  formatEstimatedSales,
  formatEstimatedSalesFull,
  formatRecentPopularity,
  formatRubberType,
  parseEstimatedSales,
  parseRecentPopularity,
} from '../../core/models/equipment.models';
import { EquipmentApiService } from '../../core/services/api.service';
import { ShareService } from '../../core/services/share.service';

const REDUNDANT_META_KEYS = new Set([
  'sourceUrl',
  'estimatedSales',
  'recentPopularity',
  'speed',
  'control',
  'spin',
  'weight',
  'plies',
  'class',
  'thickness',
  'hardness',
]);

@Component({
  selector: 'app-tinder-card',
  standalone: true,
  template: `
    @if (card(); as c) {
      <article class="tinder-card">
        <!-- En-tête compact horizontal : vignette + titre + badges -->
        <div class="compact-header">
          <div class="media-thumb">
            @if (imageUrl()) {
              <img [src]="imageUrl()" [alt]="equipmentName()" loading="lazy" />
            } @else {
              <span class="img-placeholder">{{ c.targetType === 'BLADE' ? '🏓' : '🔴' }}</span>
            }
          </div>

          <div class="header-info">
            <div class="pills-row">
              @if (showMatchBadge()) {
                <span class="match-pill">{{ c.matchInfo.matchPercentage }}% match</span>
              }
              <span class="type-pill">{{ c.targetType === 'BLADE' ? 'Bois' : 'Revêtement' }}</span>
              @if (categoryLabel()) {
                <span class="cat-badge">{{ categoryLabel() }}</span>
              }
              @if (equipmentSlug()) {
                <button
                  type="button"
                  class="share-card-btn"
                  [class.copied]="shareState() === 'copied'"
                  (click)="shareCard()"
                  title="Partager cette fiche"
                  aria-label="Partager cette fiche">
                  {{ shareState() === 'copied' ? '✓ Copié' : '📤 Partager' }}
                </button>
              }
            </div>
            <div class="brand-name">{{ equipmentBrand() }}</div>
            <h2 class="equip-name">{{ equipmentName() }}</h2>
          </div>
        </div>

        <div class="card-body">
          @if (c.matchInfo.matchedHighlights.length > 0) {
            <div class="highlights">
              @for (h of c.matchInfo.matchedHighlights; track h) {
                <span class="highlight-chip">✓ {{ h }}</span>
              }
            </div>
          }

          @if (estimatedSales() !== null || recentPopularity() !== null) {
            <section class="market-grid" aria-label="Popularité et estimations de ventes">
              @if (estimatedSales() !== null) {
                <div
                  class="market-card"
                  [class.bestseller]="isBestSeller()"
                  [title]="'Estimation mondiale cumulée depuis la sortie : ' + estimatedSalesFull()">
                  <span class="market-label">Ventes mondiales (estim.)</span>
                  <strong class="market-value">{{ estimatedSalesLabel() }}</strong>
                  <span class="market-sub">{{ salesTierLabel() }}</span>
                </div>
              }
              @if (recentPopularity(); as pop) {
                <div
                  class="market-card"
                  [class.trending]="isTrending()"
                  title="Indice estimé d'intérêt et d'achats sur les 12 derniers mois (sur 10)">
                  <span class="market-label">Popularité (12 derniers mois)</span>
                  <strong class="market-value">{{ recentPopularityLabel() }}</strong>
                  <div class="pop-bar" aria-hidden="true">
                    <div class="pop-bar-fill" [style.width.%]="pop * 10"></div>
                  </div>
                  <span class="market-sub">{{ recentPopularityTierLabel() }}</span>
                </div>
              }
            </section>
          }

          <!-- Caractéristiques condensées en grille 3 colonnes -->
          @if (c.blade; as b) {
            <section class="section">
              <div class="spec-grid">
                @if (b.weightGrams) {
                  <div class="spec-cell"><span>Poids</span><strong>{{ b.weightGrams }} g</strong></div>
                }
                @if (b.thicknessMm) {
                  <div class="spec-cell"><span>Épaisseur</span><strong>{{ b.thicknessMm }} mm</strong></div>
                }
                @if (b.composition.plyCount) {
                  <div class="spec-cell"><span>Plis</span><strong>{{ b.composition.plyCount }} plis</strong></div>
                }
                @if (b.ratings.speed) {
                  <div class="spec-cell"><span>Vitesse</span><strong>{{ b.ratings.speed }}</strong></div>
                }
                @if (b.ratings.control) {
                  <div class="spec-cell"><span>Contrôle</span><strong>{{ b.ratings.control }}</strong></div>
                }
              </div>

              @if (bladePlies().length > 0) {
                <div class="composition-line">
                  <span class="comp-label">Composition :</span>
                  @for (ply of bladePlies(); track $index) {
                    <span class="ply-chip">{{ ply }}</span>
                  }
                </div>
              }

              @if (b.availableHandles.length > 0) {
                <div class="inline-meta">
                  <span>Manches :</span> {{ b.availableHandles.join(', ') }}
                </div>
              }
            </section>
          }

          @if (c.rubber; as r) {
            <section class="section">
              <div class="spec-grid">
                <div class="spec-cell"><span>Type</span><strong>{{ formatRubberType(r.type) }}</strong></div>
                @if (r.hardness) {
                  <div class="spec-cell"><span>Dureté</span><strong>{{ r.hardness }}</strong></div>
                }
                @if (r.ratings.speed) {
                  <div class="spec-cell"><span>Vitesse</span><strong>{{ r.ratings.speed }}</strong></div>
                }
                @if (r.ratings.spin) {
                  <div class="spec-cell"><span>Spin</span><strong>{{ r.ratings.spin }}</strong></div>
                }
                @if (r.ratings.control) {
                  <div class="spec-cell"><span>Contrôle</span><strong>{{ r.ratings.control }}</strong></div>
                }
                <div class="spec-cell"><span>Surface</span><strong>{{ r.tacky ? 'Collante' : 'Non collante' }}</strong></div>
              </div>
              @if (r.availableThicknesses.length > 0) {
                <div class="inline-meta">
                  <span>Épaisseurs :</span> {{ r.availableThicknesses.join(', ') }}
                </div>
              }
            </section>
          }

          <!-- Bloc Avis mis en avant directement après les caractéristiques -->
          <section class="section reviews-section">
            <div class="section-head">
              <h4>💬 Avis ({{ reviews().length }})</h4>
            </div>
            @if (reviews().length === 0) {
              <p class="empty-reviews">Aucun avis renseigné pour le moment.</p>
            } @else {
              <div class="reviews-list">
                @for (rev of reviews(); track $index) {
                  <div class="review-box" [class.expert]="rev.authorType !== 'MANUFACTURER'">
                    <div class="review-head">
                      <span class="author-badge" [class.manuf]="rev.authorType === 'MANUFACTURER'">
                        {{ formatAuthorType(rev.authorType) }}
                      </span>
                      <strong>{{ rev.authorDisplayName }}</strong>
                      @if (rev.authorCredentials) {
                        <span class="creds">· {{ rev.authorCredentials }}</span>
                      }
                    </div>
                    @if (rev.recommendedPlayStyle) {
                      <div class="recommended-style">🎯 {{ rev.recommendedPlayStyle }}</div>
                    }
                    <ul class="bullet-list">
                      @for (line of splitBullets(rev.content); track $index) {
                        <li>{{ line }}</li>
                      }
                    </ul>
                  </div>
                }
              </div>
            }
          </section>

          <!-- Raccourcis « Trouver des équivalents » (pgvector + plis) -->
          @if (equipmentId()) {
            <section class="section similar-section">
              <div class="similar-row">
                <button
                  type="button"
                  class="similar-btn primary"
                  (click)="findSimilar('SIMILAR')"
                  title="Trouver des modèles équivalents">
                  🔁 Modèles similaires
                </button>
                <button type="button" class="similar-btn" (click)="findSimilar('MORE_CONTROL')">
                  🎯 + Contrôle
                </button>
                <button type="button" class="similar-btn" (click)="findSimilar('FASTER')">
                  ⚡ + Rapide
                </button>
                <button type="button" class="similar-btn" (click)="findSimilar('LIGHTER')">
                  🪶 + Léger
                </button>
              </div>
            </section>
          }

          <!-- Métadonnées complémentaires repliables pour économiser l'espace -->
          @if (metadataEntries().length > 0) {
            <section class="section meta-section">
              <button
                type="button"
                class="meta-toggle"
                (click)="showExtraMeta.set(!showExtraMeta())"
                [attr.aria-expanded]="showExtraMeta()">
                <span>{{ showExtraMeta() ? '▾ Masquer' : '▸ Plus de' }} détails techniques ({{ metadataEntries().length }})</span>
              </button>
              @if (showExtraMeta()) {
                <dl class="meta-list">
                  @for (entry of metadataEntries(); track entry[0]) {
                    <div class="meta-row">
                      <dt>{{ entry[0] }}</dt>
                      <dd>{{ entry[1] }}</dd>
                    </div>
                  }
                </dl>
              }
            </section>
          }
        </div>
      </article>
    }
  `,
  styles: [`
    .tinder-card {
      background: var(--surface);
      border-radius: 16px;
      overflow: hidden;
      box-shadow: var(--shadow-md);
      border: 1px solid var(--border);
    }
    .compact-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      background: #ffffff;
      border-bottom: 1px solid var(--border);
    }
    .media-thumb {
      width: 82px;
      height: 82px;
      flex-shrink: 0;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 4px;
    }
    .media-thumb img {
      max-height: 100%;
      max-width: 100%;
      object-fit: contain;
    }
    .img-placeholder {
      font-size: 32px;
      line-height: 1;
    }
    .header-info {
      min-width: 0;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .pills-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
    }
    .match-pill {
      background: var(--success);
      color: #fff;
      font-weight: 800;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .type-pill {
      background: rgba(15, 23, 42, 0.85);
      color: #fff;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 999px;
    }
    .cat-badge {
      background: #eff6ff;
      color: var(--primary);
      font-weight: 700;
      font-size: 11px;
      padding: 2px 7px;
      border-radius: 6px;
    }
    .share-card-btn {
      margin-left: auto;
      min-height: 26px;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-muted);
      color: var(--text);
      font-size: 11px;
      font-weight: 700;
      line-height: 1.2;
      flex-shrink: 0;
    }
    .share-card-btn.copied {
      background: var(--success-soft);
      border-color: #86efac;
      color: var(--success);
    }
    .share-card-btn:active {
      background: #eff6ff;
      border-color: var(--primary);
      color: var(--primary);
    }
    .brand-name {
      color: var(--brand-accent);
      font-weight: 800;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-top: 2px;
    }
    .equip-name {
      margin: 0;
      font-size: 16px;
      line-height: 1.2;
      color: var(--text);
    }
    .market-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }
    .market-card {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 7px 9px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .market-card.bestseller {
      background: #fffbeb;
      border-color: #fcd34d;
    }
    .market-card.trending {
      background: #fdf2f8;
      border-color: #f9a8d4;
    }
    .market-label {
      font-size: 10px;
      font-weight: 700;
      color: var(--text-muted);
      line-height: 1.2;
    }
    .market-card.bestseller .market-label {
      color: #b45309;
    }
    .market-card.trending .market-label {
      color: #be185d;
    }
    .market-value {
      font-size: 14px;
      font-weight: 800;
      color: var(--text);
      line-height: 1.2;
    }
    .market-card.bestseller .market-value {
      color: #92400e;
    }
    .market-card.trending .market-value {
      color: #9d174d;
    }
    .market-sub {
      font-size: 10.5px;
      font-weight: 600;
      color: var(--text-muted);
      line-height: 1.2;
    }
    .pop-bar {
      height: 4px;
      width: 100%;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.1);
      overflow: hidden;
      margin: 2px 0 1px;
    }
    .pop-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: var(--primary);
    }
    .market-card.trending .pop-bar-fill {
      background: #db2777;
    }
    .card-body {
      padding: 10px 12px 12px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .highlights {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .highlight-chip {
      background: var(--success-soft);
      color: var(--success);
      border: 1px solid #bbf7d0;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .section {
      border-top: 1px solid var(--border);
      padding-top: 8px;
    }
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 6px;
    }
    .section h4 {
      margin: 0;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text);
      font-weight: 800;
    }
    .spec-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 5px;
    }
    .spec-cell {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 5px 7px;
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .spec-cell span {
      font-size: 10px;
      color: var(--text-muted);
      line-height: 1.1;
    }
    .spec-cell strong {
      font-size: 12.5px;
      color: var(--text);
      line-height: 1.2;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .composition-line {
      margin-top: 6px;
      background: var(--brand-accent-soft);
      border: 1px solid #fed7aa;
      border-radius: 8px;
      padding: 5px 8px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
    }
    .comp-label {
      font-size: 11px;
      font-weight: 700;
      color: var(--brand-accent);
    }
    .ply-chip {
      background: #fff;
      border: 1px solid #fdba74;
      color: #9a3412;
      font-size: 11px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 5px;
    }
    .comp-text {
      font-size: 12px;
      color: #9a3412;
      font-weight: 600;
    }
    .inline-meta {
      margin-top: 5px;
      font-size: 12px;
      color: var(--text);
      line-height: 1.3;
    }
    .inline-meta span {
      color: var(--text-muted);
      font-weight: 600;
    }
    .reviews-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .review-box {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 10px;
    }
    .review-box.expert {
      background: #eff6ff;
      border-color: #bfdbfe;
    }
    .review-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
      font-size: 12px;
      margin-bottom: 5px;
    }
    .author-badge {
      background: var(--primary);
      color: #fff;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 5px;
    }
    .author-badge.manuf {
      background: #475569;
    }
    .creds {
      color: var(--text-muted);
      font-size: 11px;
    }
    .recommended-style {
      font-size: 11.5px;
      font-weight: 600;
      color: #1e40af;
      margin-bottom: 5px;
    }
    .bullet-list {
      margin: 0;
      padding-left: 16px;
      display: flex;
      flex-direction: column;
      gap: 3px;
      font-size: 12.5px;
      line-height: 1.4;
      color: var(--text);
    }
    .bullet-list li {
      word-break: break-word;
    }
    .empty-reviews {
      margin: 0;
      font-size: 12.5px;
      color: var(--text-muted);
    }
    .similar-section {
      padding-top: 8px;
    }
    .similar-row {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .similar-btn {
      min-height: 32px;
      padding: 4px 9px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-muted);
      color: var(--text);
      font-size: 11.5px;
      font-weight: 700;
      line-height: 1.2;
    }
    .similar-btn.primary {
      background: #eff6ff;
      border-color: #93c5fd;
      color: var(--primary);
    }
    .similar-btn:active {
      background: var(--primary);
      border-color: var(--primary);
      color: #fff;
    }
    .meta-section {
      padding-top: 6px;
    }
    .meta-toggle {
      background: none;
      border: none;
      padding: 2px 0;
      color: var(--text-muted);
      font-size: 12px;
      font-weight: 700;
    }
    .meta-list {
      margin: 6px 0 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      font-size: 12px;
      border-bottom: 1px dashed var(--border);
      padding-bottom: 3px;
    }
    .meta-row dt {
      color: var(--text-muted);
      font-weight: 600;
    }
    .meta-row dd {
      margin: 0;
      text-align: right;
      word-break: break-word;
    }
  `],
})
export class TinderCardComponent {
  private readonly api = inject(EquipmentApiService);
  private readonly router = inject(Router);
  private readonly shareService = inject(ShareService);

  readonly card = input.required<EquipmentCardMatch>();
  readonly showMatchBadge = input(true);
  readonly showExtraMeta = signal(false);
  readonly shareState = signal<'idle' | 'copied'>('idle');

  readonly formatRubberType = formatRubberType;
  readonly formatAuthorType = formatAuthorType;

  readonly equipmentId = computed(() => this.card().blade?.id ?? this.card().rubber?.id ?? null);
  readonly equipmentSlug = computed(() => this.card().blade?.slug ?? this.card().rubber?.slug ?? null);
  readonly equipmentBrand = computed(() => this.card().blade?.brand ?? this.card().rubber?.brand ?? '');
  readonly equipmentName = computed(() => this.card().blade?.name ?? this.card().rubber?.name ?? '');
  readonly categoryLabel = computed(() =>
    formatCategory(this.card().blade?.playStyleCategory ?? this.card().rubber?.playStyleCategory)
  );
  readonly imageUrl = computed(() =>
    this.api.resolveImageUrl(this.card().blade?.imagePath ?? this.card().rubber?.imagePath)
  );
  readonly bladePlies = computed<string[]>(() => {
    const comp = this.card().blade?.composition;
    if (!comp) return [];
    if (comp.plies && comp.plies.length > 0) return comp.plies;
    if (comp.detectedPlies && comp.detectedPlies.length > 0) return comp.detectedPlies;
    return [];
  });
  readonly reviews = computed<ReviewDto[]>(() => {
    const c = this.card();
    if (c.reviews && c.reviews.length > 0) return c.reviews;
    return c.blade?.reviews ?? c.rubber?.reviews ?? [];
  });
  readonly metadataEntries = computed(() => {
    const meta = this.card().blade?.metadata ?? this.card().rubber?.metadata ?? {};
    return Object.entries(meta).filter(([k]) => !REDUNDANT_META_KEYS.has(k));
  });
  readonly estimatedSales = computed<number | null>(() => {
    const meta = this.card().blade?.metadata ?? this.card().rubber?.metadata;
    return parseEstimatedSales(meta);
  });
  readonly estimatedSalesLabel = computed(() => formatEstimatedSales(this.estimatedSales()));
  readonly estimatedSalesFull = computed(() => formatEstimatedSalesFull(this.estimatedSales()));
  readonly isBestSeller = computed(() => {
    const sales = this.estimatedSales();
    if (sales == null) return false;
    return this.card().targetType === 'BLADE' ? sales >= 200_000 : sales >= 1_200_000;
  });
  readonly salesTierLabel = computed(() => {
    const sales = this.estimatedSales();
    if (sales == null) return '';
    if (this.card().targetType === 'BLADE') {
      if (sales >= 350_000) return '🔥 Best-seller mondial';
      if (sales >= 120_000) return 'Référence très répandue';
      if (sales >= 35_000) return 'Modèle courant';
      return 'Diffusion ciblée';
    }
    if (sales >= 2_000_000) return '🔥 Best-seller mondial';
    if (sales >= 750_000) return 'Référence très répandue';
    if (sales >= 200_000) return 'Modèle courant';
    return 'Diffusion ciblée';
  });
  readonly recentPopularity = computed<number | null>(() => {
    const meta = this.card().blade?.metadata ?? this.card().rubber?.metadata;
    return parseRecentPopularity(meta);
  });
  readonly recentPopularityLabel = computed(() => formatRecentPopularity(this.recentPopularity()));
  readonly isTrending = computed(() => {
    const score = this.recentPopularity();
    return score !== null && score >= 8.5;
  });
  readonly recentPopularityTierLabel = computed(() => {
    const score = this.recentPopularity();
    if (score == null) return '';
    if (score >= 9.0) return '⚡ Très recherché';
    if (score >= 8.0) return '🔥 Forte tendance';
    if (score >= 6.5) return 'Populaire en ce moment';
    if (score >= 5.0) return 'Demande régulière';
    return 'Peu recherché';
  });

  constructor() {
    effect(
      () => {
        this.card();
        this.showExtraMeta.set(false);
      },
      { allowSignalWrites: true }
    );
  }

  async shareCard(): Promise<void> {
    const slug = this.equipmentSlug();
    if (!slug) return;
    const outcome = await this.shareService.shareEquipment({
      targetType: this.card().targetType,
      slug,
      brand: this.equipmentBrand(),
      name: this.equipmentName(),
    });
    if (outcome === 'copied') {
      this.shareState.set('copied');
      setTimeout(() => this.shareState.set('idle'), 2200);
    }
  }

  findSimilar(modifier: SimilarityModifier): void {
    const id = this.equipmentId();
    if (!id) return;
    this.router.navigate(['/discover'], {
      queryParams: {
        similarTo: id,
        targetType: this.card().targetType,
        name: this.equipmentName(),
        modifier,
      },
    });
  }

  splitBullets(content: string): string[] {
    return (content || '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter((l) => l.length > 0);
  }
}
