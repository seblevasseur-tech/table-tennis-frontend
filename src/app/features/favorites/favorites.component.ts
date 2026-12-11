import { Component, inject } from '@angular/core';
import { SavedMatchEntry, formatCategory } from '../../core/models/equipment.models';
import { EquipmentApiService } from '../../core/services/api.service';
import { FavoritesService } from '../../core/services/favorites.service';

@Component({
  selector: 'app-favorites',
  standalone: true,
  template: `
    <div class="fav-page">
      <header class="fav-header">
        <h1>Mes Matchs ({{ favorites.entries().length }})</h1>
        <p>Historique local de vos matchs avec la requête de recherche associée.</p>
      </header>

      @if (favorites.entries().length === 0) {
        <div class="empty-box">
          Aucun match enregistré pour le moment. Swipez sur « Découvrir » pour sauvegarder vos favoris !
        </div>
      } @else {
        <div class="fav-list">
          @for (entry of favorites.entries(); track entry.id) {
            <article class="fav-card">
              <div class="fav-top">
                <span class="match-tag">{{ entry.card.matchInfo.matchPercentage }}% match</span>
                @if (entry.searchQuery) {
                  <span class="query-tag">« {{ entry.searchQuery }} »</span>
                } @else {
                  <span class="query-tag">Découverte libre</span>
                }
                <button type="button" class="btn-del" (click)="favorites.removeMatch(entry.id)" aria-label="Supprimer">
                  🗑
                </button>
              </div>
              <div class="fav-body">
                <div class="thumb">
                  @if (getImage(entry)) {
                    <img [src]="getImage(entry)" [alt]="getName(entry)" />
                  } @else {
                    <span>🏓</span>
                  }
                </div>
                <div class="info">
                  <div class="brand">{{ getBrand(entry) }}</div>
                  <div class="name">{{ getName(entry) }}</div>
                  <div class="meta">
                    <span>{{ entry.card.targetType === 'BLADE' ? 'Bois' : 'Revêtement' }}</span>
                    @if (getCategory(entry)) {
                      <span>· {{ getCategory(entry) }}</span>
                    }
                    <span>· {{ entry.card.reviews.length }} avis</span>
                  </div>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .fav-page {
      max-width: 600px;
      margin: 0 auto;
      padding: 12px 12px calc(var(--nav-height) + 24px);
    }
    .fav-header h1 {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
    }
    .fav-header p {
      margin: 4px 0 14px;
      font-size: 13px;
      color: var(--text-muted);
    }
    .empty-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 28px 16px;
      text-align: center;
      color: var(--text-muted);
      font-size: 14px;
    }
    .fav-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .fav-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 12px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .fav-top {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
    }
    .match-tag {
      background: var(--success-soft);
      color: var(--success);
      border: 1px solid #bbf7d0;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .query-tag {
      flex: 1;
      color: var(--text-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .btn-del {
      min-width: 36px;
      min-height: 36px;
      border-radius: 9px;
      border: 1px solid #fecaca;
      background: var(--danger-soft);
      color: var(--danger);
    }
    .fav-body {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .thumb {
      width: 56px;
      height: 56px;
      flex-shrink: 0;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 4px;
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
    .brand {
      color: var(--brand-accent);
      font-weight: 800;
      font-size: 12px;
      text-transform: uppercase;
    }
    .name {
      font-size: 15px;
      font-weight: 700;
      color: var(--text);
    }
    .meta {
      margin-top: 3px;
      font-size: 12px;
      color: var(--text-muted);
      display: flex;
      gap: 6px;
    }
  `],
})
export class FavoritesComponent {
  readonly favorites = inject(FavoritesService);
  private readonly api = inject(EquipmentApiService);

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
}
