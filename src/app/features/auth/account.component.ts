import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="account-page">
      @if (auth.user(); as u) {
        <section class="card">
          <div class="avatar">{{ u.username.slice(0, 2).toUpperCase() }}</div>
          <h1>{{ u.displayName }}</h1>
          <p class="username">&#64;{{ u.username }}</p>
          @if (u.credentials) {
            <p class="creds">{{ u.credentials }}</p>
          }

          <div class="roles-row">
            @for (r of u.roles; track r) {
              <span class="role-badge" [class.reviewer]="r === 'REVIEWER'" [class.admin]="r === 'ADMIN'">
                {{ r }}
              </span>
            }
          </div>

          <div class="permissions-info">
            @if (auth.isReviewer()) {
              <p class="ok">✓ Vous avez le droit <strong>REVIEWER</strong> : édition du catalogue, métadonnées, avis constructeurs et modération des avis activés.</p>
            } @else {
              <p class="muted">Catalogue / administration en lecture seule (le droit <strong>REVIEWER</strong> est requis pour modifier).</p>
            }
            @if (auth.isAdmin()) {
              <a routerLink="/users" class="btn-admin">Gérer les rôles utilisateurs (ADMIN) →</a>
            }
          </div>

          <button type="button" class="btn-logout" (click)="auth.logout()">Se déconnecter</button>
        </section>
      } @else {
        <section class="card">
          <div class="tabs">
            <button type="button" [class.active]="mode() === 'login'" (click)="mode.set('login'); error.set(null)">
              Connexion
            </button>
            <button type="button" [class.active]="mode() === 'register'" (click)="mode.set('register'); error.set(null)">
              Créer un compte
            </button>
          </div>

          @if (error()) {
            <div class="error-box">{{ error() }}</div>
          }

          <form (ngSubmit)="submit()">
            <label>
              <span>Identifiant</span>
              <input type="text" name="username" [(ngModel)]="username" required autocomplete="username" placeholder="ex. reviewer" />
            </label>
            @if (mode() === 'register') {
              <label>
                <span>Nom affiché (optionnel)</span>
                <input type="text" name="displayName" [(ngModel)]="displayName" placeholder="ex. Marc" />
              </label>
            }
            <label>
              <span>Mot de passe</span>
              <input type="password" name="password" [(ngModel)]="password" required autocomplete="current-password" placeholder="••••••" />
            </label>
            <button type="submit" class="btn-submit" [disabled]="loading()">
              {{ loading() ? 'Chargement...' : (mode() === 'login' ? 'Se connecter' : 'Créer mon compte (USER)') }}
            </button>
          </form>

          <p class="note">
            La recherche et la consultation du catalogue sont 100 % gratuites sans connexion.
            Connectez-vous pour enregistrer votre historique de matchs (rôle <strong>USER</strong> par défaut) ou accéder aux droits <strong>REVIEWER</strong> / <strong>ADMIN</strong>.
          </p>
        </section>
      }
    </div>
  `,
  styles: [`
    .account-page {
      max-width: 460px;
      margin: 0 auto;
      padding: 16px 12px calc(var(--nav-height) + 28px);
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 20px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .avatar {
      width: 56px;
      height: 56px;
      border-radius: 16px;
      background: var(--primary);
      color: #fff;
      font-weight: 800;
      font-size: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    h1 { margin: 0; font-size: 20px; }
    .username { margin: -10px 0 0; color: var(--text-muted); font-size: 14px; }
    .creds { margin: -8px 0 0; color: var(--brand-accent); font-weight: 700; font-size: 13px; }
    .roles-row { display: flex; flex-wrap: wrap; gap: 6px; }
    .role-badge {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 800;
      background: #e2e8f0;
      color: #334155;
    }
    .role-badge.reviewer { background: var(--success-soft); color: var(--success); border: 1px solid #bbf7d0; }
    .role-badge.admin { background: var(--brand-accent-soft); color: var(--brand-accent); border: 1px solid #fed7aa; }
    .permissions-info {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      font-size: 13px;
    }
    .permissions-info p { margin: 0; line-height: 1.45; }
    .permissions-info .ok { color: var(--success); }
    .permissions-info .muted { color: var(--text-muted); }
    .btn-admin {
      display: block;
      text-align: center;
      text-decoration: none;
      padding: 12px;
      border-radius: 11px;
      background: var(--brand-accent);
      color: #fff;
      font-weight: 700;
    }
    .btn-logout {
      min-height: 46px;
      border-radius: 12px;
      border: 1px solid #fecaca;
      background: var(--danger-soft);
      color: var(--danger);
      font-weight: 700;
      font-size: 15px;
    }
    .tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      background: #e2e8f0;
      padding: 3px;
      border-radius: 12px;
      gap: 4px;
    }
    .tabs button {
      min-height: 40px;
      border: none;
      border-radius: 9px;
      background: transparent;
      font-weight: 700;
      color: var(--text-muted);
    }
    .tabs button.active {
      background: var(--surface);
      color: var(--text);
      box-shadow: var(--shadow-sm);
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      font-weight: 600;
      color: var(--text-muted);
    }
    input {
      min-height: 44px;
      padding: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface-muted);
    }
    .btn-submit {
      min-height: 48px;
      border-radius: 12px;
      border: none;
      background: var(--primary);
      color: #fff;
      font-weight: 700;
      font-size: 15px;
      margin-top: 4px;
    }
    .error-box {
      background: var(--danger-soft);
      border: 1px solid #fecaca;
      color: var(--danger);
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
    }
    .note {
      margin: 0;
      font-size: 12px;
      line-height: 1.5;
      color: var(--text-muted);
    }
  `],
})
export class AccountComponent {
  readonly auth = inject(AuthService);

  readonly mode = signal<'login' | 'register'>('login');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  username = '';
  password = '';
  displayName = '';

  submit(): void {
    this.error.set(null);
    this.loading.set(true);
    const req$ =
      this.mode() === 'login'
        ? this.auth.login(this.username, this.password)
        : this.auth.register(this.username, this.password, this.displayName);

    req$.subscribe({
      next: () => {
        this.loading.set(false);
        this.password = '';
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'Identifiant ou mot de passe invalide.');
      },
    });
  }
}
