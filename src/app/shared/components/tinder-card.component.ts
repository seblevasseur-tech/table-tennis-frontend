import { Component, computed, inject, input } from '@angular/core';
import {
  EquipmentCardMatch,
  formatAuthorType,
  formatCategory,
  formatConstruction,
  formatRubberType,
} from '../../core/models/equipment.models';
import { EquipmentApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-tinder-card',
  standalone: true,
  template: `
    @if (card(); as c) {
      <article class="tinder-card">
        <div class="media-header">
          <div class="match-pill">{{ c.matchInfo.matchPercentage }}% match</div>
          <span class="type-pill">{{ c.targetType === 'BLADE' ? 'Bois' : 'Revêtement' }}</span>
          @if (imageUrl()) {
            <img [src]="imageUrl()" [alt]="equipmentName()" loading="lazy" />
          } @else {
            <div class="img-placeholder">🏓</div>
          }
        </div>

        <div class="card-body">
          <div class="title-block">
            <div class="brand-name">{{ equipmentBrand() }}</div>
            <h2 class="equip-name">{{ equipmentName() }}</h2>
            @if (categoryLabel()) {
              <span class="cat-badge">{{ categoryLabel() }}</span>
            }
          </div>

          @if (c.matchInfo.matchedHighlights.length > 0) {
            <div class="highlights">
              @for (h of c.matchInfo.matchedHighlights; track h) {
                <span class="highlight-chip">✓ {{ h }}</span>
              }
            </div>
          }

          <!-- Bloc caractéristiques complètes -->
          @if (c.blade; as b) {
            <section class="section">
              <h4>Caractéristiques du bois</h4>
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
                @if (b.composition.construction) {
                  <div class="spec-cell"><span>Construction</span><strong>{{ formatConstruction(b.composition.construction) }}</strong></div>
                }
                @if (b.ratings.speed) {
                  <div class="spec-cell"><span>Vitesse</span><strong>{{ b.ratings.speed }}</strong></div>
                }
                @if (b.ratings.control) {
                  <div class="spec-cell"><span>Contrôle</span><strong>{{ b.ratings.control }}</strong></div>
                }
              </div>

              @if (b.composition.plies.length > 0) {
                <div class="composition-box">
                  <span class="comp-label">Composition pli par pli</span>
                  <div class="plies-row">
                    @for (ply of b.composition.plies; track $index) {
                      <span class="ply-chip">{{ ply }}</span>
                    }
                  </div>
                </div>
              } @else if (b.composition.pliesSummary) {
                <div class="composition-box">
                  <span class="comp-label">Structure</span>
                  <p class="comp-text">{{ b.composition.pliesSummary }}</p>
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
              <h4>Caractéristiques du revêtement</h4>
              <div class="spec-grid">
                <div class="spec-cell"><span>Type</span><strong>{{ formatRubberType(r.type) }}</strong></div>
                @if (r.hardness) {
                  <div class="spec-cell"><span>Dureté</span><strong>{{ r.hardness }}</strong></div>
                }
                @if (r.ratings.speed) {
                  <div class="spec-cell"><span>Vitesse</span><strong>{{ r.ratings.speed }}</strong></div>
                }
                @if (r.ratings.spin) {
                  <div class="spec-cell"><span>Adhérence</span><strong>{{ r.ratings.spin }}</strong></div>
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

          @if (metadataEntries().length > 0) {
            <section class="section">
              <h4>Métadonnées</h4>
              <dl class="meta-list">
                @for (entry of metadataEntries(); track entry[0]) {
                  <div class="meta-row">
                    <dt>{{ entry[0] }}</dt>
                    <dd>{{ entry[1] }}</dd>
                  </div>
                }
              </dl>
            </section>
          }

          <!-- Bloc avis constructeur & experts -->
          <section class="section">
            <h4>Avis ({{ c.reviews.length }})</h4>
            @if (c.reviews.length === 0) {
              <p class="empty-reviews">Aucun avis renseigné pour le moment.</p>
            } @else {
              <div class="reviews-list">
                @for (rev of c.reviews; track rev.id ?? $index) {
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
        </div>
      </article>
    }
  `,
  styles: [`
    .tinder-card {
      background: var(--surface);
      border-radius: 20px;
      overflow: hidden;
      box-shadow: var(--shadow-md);
      border: 1px solid var(--border);
    }
    .media-header {
      position: relative;
      background: #ffffff;
      height: 240px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      border-bottom: 1px solid var(--border);
    }
    .media-header img {
      max-height: 100%;
      max-width: 100%;
      object-fit: contain;
    }
    .img-placeholder { font-size: 48px; }
    .match-pill {
      position: absolute;
      top: 12px;
      left: 12px;
      background: var(--success);
      color: #fff;
      font-weight: 800;
      font-size: 13px;
      padding: 5px 11px;
      border-radius: 999px;
      box-shadow: 0 2px 8px rgba(22, 163, 74, 0.35);
    }
    .type-pill {
      position: absolute;
      top: 12px;
      right: 12px;
      background: rgba(15, 23, 42, 0.82);
      color: #fff;
      font-size: 12px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
    }
    .card-body {
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .title-block {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .brand-name {
      color: var(--brand-accent);
      font-weight: 800;
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .equip-name {
      margin: 0;
      font-size: 19px;
      line-height: 1.25;
      color: var(--text);
    }
    .cat-badge {
      align-self: flex-start;
      margin-top: 4px;
      background: #eff6ff;
      color: var(--primary);
      font-weight: 700;
      font-size: 12px;
      padding: 3px 9px;
      border-radius: 8px;
    }
    .highlights {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .highlight-chip {
      background: var(--success-soft);
      color: var(--success);
      border: 1px solid #bbf7d0;
      font-size: 12px;
      font-weight: 600;
      padding: 4px 9px;
      border-radius: 999px;
    }
    .section {
      border-top: 1px solid var(--border);
      padding-top: 12px;
    }
    .section h4 {
      margin: 0 0 10px;
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted);
    }
    .spec-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    .spec-cell {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .spec-cell span {
      font-size: 11px;
      color: var(--text-muted);
    }
    .spec-cell strong {
      font-size: 14px;
      color: var(--text);
    }
    .composition-box {
      margin-top: 10px;
      background: var(--brand-accent-soft);
      border: 1px solid #fed7aa;
      border-radius: 10px;
      padding: 10px;
    }
    .comp-label {
      display: block;
      font-size: 11px;
      font-weight: 700;
      color: var(--brand-accent);
      margin-bottom: 6px;
    }
    .plies-row {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .ply-chip {
      background: #fff;
      border: 1px solid #fdba74;
      color: #9a3412;
      font-size: 12px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 6px;
    }
    .comp-text {
      margin: 0;
      font-size: 13px;
      color: #9a3412;
      font-weight: 600;
    }
    .inline-meta {
      margin-top: 8px;
      font-size: 13px;
      color: var(--text);
    }
    .inline-meta span {
      color: var(--text-muted);
      font-weight: 600;
    }
    .meta-list {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
      border-bottom: 1px dashed var(--border);
      padding-bottom: 4px;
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
    .reviews-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .review-box {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 12px;
    }
    .review-box.expert {
      background: #eff6ff;
      border-color: #bfdbfe;
    }
    .review-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      margin-bottom: 6px;
    }
    .author-badge {
      background: var(--primary);
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 6px;
    }
    .author-badge.manuf {
      background: #475569;
    }
    .creds {
      color: var(--text-muted);
      font-size: 12px;
    }
    .bullet-list {
      margin: 0;
      padding-left: 18px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      line-height: 1.45;
    }
    .empty-reviews {
      margin: 0;
      font-size: 13px;
      color: var(--text-muted);
    }
  `],
})
export class TinderCardComponent {
  private readonly api = inject(EquipmentApiService);

  readonly card = input.required<EquipmentCardMatch>();

  readonly formatConstruction = formatConstruction;
  readonly formatRubberType = formatRubberType;
  readonly formatAuthorType = formatAuthorType;

  readonly equipmentBrand = computed(() => this.card().blade?.brand ?? this.card().rubber?.brand ?? '');
  readonly equipmentName = computed(() => this.card().blade?.name ?? this.card().rubber?.name ?? '');
  readonly categoryLabel = computed(() =>
    formatCategory(this.card().blade?.playStyleCategory ?? this.card().rubber?.playStyleCategory)
  );
  readonly imageUrl = computed(() =>
    this.api.resolveImageUrl(this.card().blade?.imagePath ?? this.card().rubber?.imagePath)
  );
  readonly metadataEntries = computed(() => {
    const meta = this.card().blade?.metadata ?? this.card().rubber?.metadata ?? {};
    return Object.entries(meta).filter(([k]) => k !== 'sourceUrl');
  });

  splitBullets(content: string): string[] {
    return (content || '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter((l) => l.length > 0);
  }
}
