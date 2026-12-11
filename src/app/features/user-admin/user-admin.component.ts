import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PageResult } from '../../core/models/equipment.models';
import { EquipmentApiService } from '../../core/services/api.service';
import { AuthService, UserProfile, UserRole } from '../../core/services/auth.service';

@Component({
  selector: 'app-user-admin',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="users-page">
      <header class="users-header">
        <h1>Gestion des utilisateurs</h1>
        <p>Attribuez ou retirez les rôles <strong>REVIEWER</strong> et <strong>ADMIN</strong>.</p>

        @if (auth.isAdmin()) {
          <div class="search-row">
            <input
              type="search"
              [ngModel]="usernameFilter()"
              (ngModelChange)="usernameFilter.set($event)"
              (keyup.enter)="loadUsers(0)"
              placeholder="Filtrer par identifiant..." />
            <button type="button" (click)="loadUsers(0)">Filtrer</button>
          </div>
        }
      </header>

      @if (!auth.isAdmin()) {
        <div class="error-box">Accès refusé : le droit ADMIN est requis pour cette page.</div>
      } @else {
        @if (error()) {
          <div class="error-box">{{ error() }}</div>
        }
        @if (toast()) {
          <div class="toast">{{ toast() }}</div>
        }

        @if (loading()) {
          <div class="state-box">Chargement des comptes...</div>
        } @else {
          <div class="user-list">
            @for (u of userPage()?.items ?? []; track u.id) {
              <article class="user-card">
                <div class="user-top">
                  <div>
                    <div class="uname">&#64;{{ u.username }}</div>
                    <div class="dname">{{ u.displayName }}</div>
                  </div>
                  <div class="badges">
                    @for (r of u.roles; track r) {
                      <span class="role-pill" [class.rev]="r === 'REVIEWER'" [class.adm]="r === 'ADMIN'">{{ r }}</span>
                    }
                  </div>
                </div>

                <label class="creds-field">
                  <span>Titre affiché sur les avis (optionnel)</span>
                  <input
                    type="text"
                    [ngModel]="u.credentials ?? ''"
                    (ngModelChange)="u.credentials = $event"
                    placeholder="ex. Entraîneur DEJEPS, Joueur N°120..." />
                </label>

                <div class="toggles">
                  <button
                    type="button"
                    class="toggle-btn"
                    [class.on]="hasRole(u, 'REVIEWER')"
                    [disabled]="savingId() === u.id"
                    (click)="toggleRole(u, 'REVIEWER')">
                    {{ hasRole(u, 'REVIEWER') ? '✓ REVIEWER actif' : '+ Donner REVIEWER' }}
                  </button>
                  <button
                    type="button"
                    class="toggle-btn admin"
                    [class.on]="hasRole(u, 'ADMIN')"
                    [disabled]="savingId() === u.id"
                    (click)="toggleRole(u, 'ADMIN')">
                    {{ hasRole(u, 'ADMIN') ? '✓ ADMIN actif' : '+ Donner ADMIN' }}
                  </button>
                  <button
                    type="button"
                    class="save-creds-btn"
                    [disabled]="savingId() === u.id"
                    (click)="saveUser(u, u.roles)">
                    Enregistrer titre
                  </button>
                </div>
              </article>
            } @empty {
              <div class="state-box">Aucun utilisateur trouvé pour cet identifiant.</div>
            }
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .users-page {
      max-width: 640px;
      margin: 0 auto;
      padding: 12px 12px calc(var(--nav-height) + 28px);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .users-header h1 { margin: 0; font-size: 20px; font-weight: 800; }
    .users-header p { margin: 4px 0 10px; font-size: 13px; color: var(--text-muted); }
    .search-row { display: flex; gap: 6px; }
    .search-row input {
      flex: 1;
      min-width: 0;
      min-height: 44px;
      padding: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 11px;
      background: var(--surface);
    }
    .search-row button {
      min-height: 44px;
      padding: 0 16px;
      border-radius: 11px;
      border: none;
      background: var(--primary);
      color: #fff;
      font-weight: 700;
    }
    .user-list { display: flex; flex-direction: column; gap: 10px; }
    .user-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 14px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .user-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    .uname { font-weight: 800; font-size: 15px; color: var(--brand-accent); }
    .dname { font-size: 13px; color: var(--text-muted); }
    .badges { display: flex; flex-wrap: wrap; gap: 4px; }
    .role-pill {
      font-size: 11px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 999px;
      background: #e2e8f0;
      color: #334155;
    }
    .role-pill.rev { background: var(--success-soft); color: var(--success); }
    .role-pill.adm { background: var(--brand-accent-soft); color: var(--brand-accent); }
    .creds-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
    }
    .creds-field input {
      min-height: 40px;
      padding: 6px 10px;
      border: 1px solid var(--border);
      border-radius: 9px;
      background: var(--surface-muted);
    }
    .toggles { display: flex; flex-wrap: wrap; gap: 6px; }
    .toggle-btn, .save-creds-btn {
      min-height: 40px;
      padding: 6px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface-muted);
      font-size: 13px;
      font-weight: 700;
      color: var(--text);
    }
    .toggle-btn.on {
      background: var(--success-soft);
      border-color: #86efac;
      color: var(--success);
    }
    .toggle-btn.admin.on {
      background: var(--brand-accent-soft);
      border-color: #fdba74;
      color: var(--brand-accent);
    }
    .state-box {
      text-align: center;
      padding: 24px;
      background: var(--surface);
      border-radius: 14px;
      color: var(--text-muted);
    }
    .error-box {
      background: var(--danger-soft);
      border: 1px solid #fecaca;
      color: var(--danger);
      padding: 12px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 600;
    }
    .toast {
      background: #0f172a;
      color: #fff;
      padding: 10px 14px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
    }
  `],
})
export class UserAdminComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(EquipmentApiService);

  readonly usernameFilter = signal('');
  readonly loading = signal(false);
  readonly savingId = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly toast = signal<string | null>(null);
  readonly userPage = signal<PageResult<UserProfile> | null>(null);

  ngOnInit(): void {
    if (this.auth.isAdmin()) {
      this.loadUsers(0);
    }
  }

  loadUsers(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.searchUsers(this.usernameFilter(), page, 30).subscribe({
      next: (res) => {
        this.userPage.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || 'Impossible de charger les utilisateurs.');
        this.loading.set(false);
      },
    });
  }

  hasRole(u: UserProfile, role: UserRole): boolean {
    return u.roles.includes(role);
  }

  toggleRole(u: UserProfile, role: UserRole): void {
    const set = new Set<UserRole>(u.roles);
    if (set.has(role)) {
      set.delete(role);
    } else {
      set.add(role);
    }
    set.add('USER');
    this.saveUser(u, Array.from(set));
  }

  saveUser(u: UserProfile, roles: UserRole[]): void {
    this.savingId.set(u.id);
    this.error.set(null);
    this.api.updateUserRoles(u.id, roles, u.credentials).subscribe({
      next: (updated) => {
        this.savingId.set(null);
        const current = this.userPage();
        if (current) {
          this.userPage.set({
            ...current,
            items: current.items.map((item) => (item.id === updated.id ? updated : item)),
          });
        }
        if (this.auth.user()?.id === updated.id) {
          this.auth.refreshMe().subscribe();
        }
        this.toast.set(`Rôles mis à jour pour @${updated.username}`);
        setTimeout(() => this.toast.set(null), 2500);
      },
      error: (err) => {
        this.savingId.set(null);
        this.error.set(err?.error?.message || 'Erreur lors de la mise à jour des rôles.');
      },
    });
  }
}
