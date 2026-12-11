import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { TinderCardComponent } from '../../shared/components/tinder-card.component';

@Component({
  selector: 'app-favorites',
  standalone: true,
  imports: [RouterLink, TinderCardComponent],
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
          <p>Historique de vos matchs enregistrés avec la requête de recherche associée et tous leurs avis.</p>
        </header>

        @if (favorites.entries().length === 0) {
          <div class="empty-box">
            Aucun match enregistré pour le moment. Lancez une recherche dans « Découvrir » pour sauvegarder vos favoris !
          </div>
        } @else {
          <div class="fav-list">
            @for (entry of favorites.entries(); track entry.id) {
              <div class="saved-match-item">
                <div class="saved-match-bar">
                  <span class="query-tag">
                    🔍 {{ entry.searchQuery ? '« ' + entry.searchQuery + ' »' : 'Recherche enregistrée' }}
                  </span>
                  <button
                    type="button"
                    class="btn-del"
                    (click)="favorites.removeMatch(entry.id)"
                    aria-label="Supprimer ce match">
                    🗑 Supprimer
                  </button>
                </div>
                <app-tinder-card [card]="entry.card" />
              </div>
            }
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .fav-page {
      max-width: 540px;
      margin: 0 auto;
      padding: 12px 12px calc(var(--nav-height) + 28px);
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
      gap: 18px;
    }
    .saved-match-item {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .saved-match-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 0 4px;
    }
    .query-tag {
      flex: 1;
      min-width: 0;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--text-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .btn-del {
      flex-shrink: 0;
      min-height: 32px;
      padding: 0 10px;
      border-radius: 999px;
      border: 1px solid #fecaca;
      background: var(--danger-soft);
      color: var(--danger);
      font-size: 12px;
      font-weight: 700;
    }
  `],
})
export class FavoritesComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly favorites = inject(FavoritesService);

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.favorites.refreshFromServer();
    }
  }
}
