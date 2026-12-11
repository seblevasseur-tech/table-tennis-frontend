import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ReviewDto,
  SavedMatchEntry,
  formatAuthorType,
  formatCategory,
} from '../../core/models/equipment.models';
import { EquipmentApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { FavoritesService } from '../../core/services/favorites.service';

@Component({
  selector: 'app-favorites',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="fav-page">
      @if (!auth.isLoggedIn()) {
        <header class="fav-header">
          <h1>Mes Matchs</h1>
          <p>Enregistrez vos coups de cœur matériels avec la recherche associée.</p>
        </header>

        <div class="auth-gate">
          <div class="gate-icon">🔒</div>
          <h2>Connexion requise</h2>
          <p>
            Connectez-vous ou créez un compte gratuit pour sauvegarder vos matchs
            et les retrouver à tout moment.
          </p>
          <a routerLink="/account" class="btn-login">Se connecter / Créer un compte</a>
        </div>
      } @else {
        <header class="fav-header">
          <h1>Mes Matchs ({{ favorites.entries().length }})</h1>
          <p>Touchez un match pour lire les avis complets.</p>
        </header>

        @if (favorites.entries().length === 0) {
          <div class="empty-box">
            Aucun match enregistré pour le moment. Lancez une recherche dans « Découvrir » pour sauvegarder vos favoris !
          </div>
        } @else {
          <div class="fav-list">
            @for (entry of favorites.entries(); track entry.id) {
              @let reviews = getReviews(entry);
              @let expanded = isExpanded(entry.id);
              <article class="fav-card" [class.expanded]="expanded">
                <div class="fav-top">
                  <span class="match-tag">{{ entry.card.matchInfo.matchPercentage }}%</span>
                  @if (entry.searchQuery) {
                    <span class="query-tag">« {{ entry.searchQuery }} »</span>
                  } @else {
                    <span class="query-tag">Recherche filtrée</span>
                  }
                  <button
                    type="button"
                    class="btn-reviews"
                    (click)="toggleExpand(entry.id)"
                    [attr.aria-expanded]="expanded">
                    💬 {{ reviews.length }} avis {{ expanded ? '▴' : '▾' }}
                  </button>
                  <button type="button" class="btn-del" (click)="favorites.removeMatch(entry.id)" aria-label="Supprimer">
                    🗑
                  </button>
                </div>

                <div class="fav-body" (click)="toggleExpand(entry.id)">
                  <div class="thumb">
                    @if (getImage(entry)) {
                      <img [src]="getImage(entry)" [alt]="getName(entry)" />
                    } @else {
                      <span>{{ entry.card.targetType === 'BLADE' ? '🏓' : '🔴' }}</span>
                    }
                  </div>
                  <div class="info">
                    <div class="brand-row">
                      <span class="brand">{{ getBrand(entry) }}</span>
                      <span class="meta-pill">{{ entry.card.targetType === 'BLADE' ? 'Bois' : 'Revêtement' }}</span>
                      @if (getCategory(entry)) {
                        <span class="meta-pill cat">{{ getCategory(entry) }}</span>
                      }
                    </div>
                    <div class="name">{{ getName(entry) }}</div>
                  </div>
                </div>

                @if (expanded) {
                  <div class="fav-reviews">
                    @if (reviews.length === 0) {
                      <p class="empty-reviews">Aucun avis renseigné pour ce matériel.</p>
                    } @else {
                      @for (rev of reviews; track rev.id ?? $index) {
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
                    }
                  </div>
                }
              </article>
            }
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .fav-page {
      max-width: 600px;
      margin: 0 auto;
      padding: 8px 10px calc(var(--nav-height) + 20px);
    }
    .fav-header h1 {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
    }
    .fav-header p {
      margin: 2px 0 10px;
      font-size: 12px;
      color: var(--text-muted);
    }
    .auth-gate {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px 16px;
      text-align: center;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .gate-icon {
      font-size: 28px;
      line-height: 1;
    }
    .auth-gate h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 800;
    }
    .auth-gate p {
      margin: 0;
      font-size: 13px;
      color: var(--text-muted);
      max-width: 340px;
      line-height: 1.4;
    }
    .btn-login {
      margin-top: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 42px;
      padding: 0 18px;
      border-radius: 10px;
      background: var(--primary);
      color: #fff;
      font-weight: 700;
      font-size: 13px;
      text-decoration: none;
    }
    .empty-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 22px 14px;
      text-align: center;
      color: var(--text-muted);
      font-size: 13px;
    }
    .fav-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .fav-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 8px 10px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .fav-card.expanded {
      border-color: #bfdbfe;
    }
    .fav-top {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
    }
    .match-tag {
      background: var(--success-soft);
      color: var(--success);
      border: 1px solid #bbf7d0;
      font-weight: 800;
      padding: 1px 7px;
      border-radius: 999px;
      flex-shrink: 0;
    }
    .query-tag {
      flex: 1;
      color: var(--text-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .btn-reviews {
      min-height: 28px;
      padding: 0 8px;
      border-radius: 8px;
      border: 1px solid #bfdbfe;
      background: #eff6ff;
      color: var(--primary);
      font-size: 11.5px;
      font-weight: 700;
      flex-shrink: 0;
    }
    .btn-del {
      min-width: 28px;
      min-height: 28px;
      border-radius: 8px;
      border: 1px solid #fecaca;
      background: var(--danger-soft);
      color: var(--danger);
      font-size: 12px;
      flex-shrink: 0;
    }
    .fav-body {
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
    }
    .thumb {
      width: 46px;
      height: 46px;
      flex-shrink: 0;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 3px;
    }
    .thumb img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .info {
      min-width: 0;
      flex: 1;
    }
    .brand-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
    }
    .brand {
      color: var(--brand-accent);
      font-weight: 800;
      font-size: 11px;
      text-transform: uppercase;
    }
    .meta-pill {
      font-size: 10.5px;
      font-weight: 600;
      color: var(--text-muted);
      background: var(--surface-muted);
      border: 1px solid var(--border);
      padding: 0 6px;
      border-radius: 5px;
    }
    .meta-pill.cat {
      background: #eff6ff;
      border-color: #bfdbfe;
      color: var(--primary);
    }
    .name {
      margin-top: 2px;
      font-size: 14px;
      font-weight: 700;
      color: var(--text);
      line-height: 1.25;
    }
    .fav-reviews {
      border-top: 1px solid var(--border);
      padding-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .review-box {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 7px 9px;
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
      margin-bottom: 4px;
    }
    .author-badge {
      background: var(--primary);
      color: #fff;
      font-size: 10px;
      font-weight: 700;
      padding: 1px 6px;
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
      margin-bottom: 4px;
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
    .empty-reviews {
      margin: 0;
      font-size: 12px;
      color: var(--text-muted);
    }
  `],
})
export class FavoritesComponent {
  readonly auth = inject(AuthService);
  readonly favorites = inject(FavoritesService);
  private readonly api = inject(EquipmentApiService);

  readonly formatAuthorType = formatAuthorType;
  private readonly expandedIds = signal<Set<string>>(new Set());

  isExpanded(id: string): boolean {
    return this.expandedIds().has(id);
  }

  toggleExpand(id: string): void {
    this.expandedIds.update((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  getReviews(e: SavedMatchEntry): ReviewDto[] {
    if (e.card.reviews && e.card.reviews.length > 0) return e.card.reviews;
    return e.card.blade?.reviews ?? e.card.rubber?.reviews ?? [];
  }

  getBrand(e: SavedMatchEntry): string {
    return e.card.blade?.brand ?? e.card.rubber?.brand ?? '';
  }

  getName(e: SavedMatchEntry): string {
    return e.card.blade?.name ?? e.card.rubber?.name ?? '';
  }

  getImage(e: SavedMatchEntry): string {
    return this.api.resolveImageUrl(e.card.blade?.imagePath ?? e.card.rubber?.imagePath);
  }

  getCategory(e: SavedMatchEntry): string {
    return formatCategory(e.card.blade?.playStyleCategory ?? e.card.rubber?.playStyleCategory);
  }

  splitBullets(content: string): string[] {
    return (content || '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter((l) => l.length > 0);
  }
}
