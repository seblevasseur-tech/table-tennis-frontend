import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SavedMatchEntry, formatCategory } from '../../core/models/equipment.models';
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
          <p>Historique de vos matchs enregistrés avec la requête de recherche associée.</p>
        </header>

        @if (favorites.entries().length === 0) {
          <div class="empty-box">
            Aucun match enregistré pour le moment. Lancez une recherche dans « Découvrir » pour sauvegarder vos favoris !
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
                    <span class="query-tag">Recherche filtrée</span>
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
    .auth-gate {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 28px 18px;
      text-align: center;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .gate-icon {
      font-size: 32px;
      line-height: 1;
    }
    .auth-gate h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
    }
    .auth-gate p {
      margin: 0;
      font-size: 14px;
      color: var(--text-muted);
      max-width: 340px;
      line-height: 1.45;
    }
    .btn-login {
      margin-top: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 46px;
      padding: 0 20px;
      border-radius: 12px;
      background: var(--primary);
      color: #fff;
      font-weight: 700;
      font-size: 14px;
      text-decoration: none;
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
  readonly auth = inject(AuthService);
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
