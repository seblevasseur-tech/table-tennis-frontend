import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EquipmentCardMatch, EquipmentTargetType } from '../../core/models/equipment.models';
import { EquipmentApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { TinderCardComponent } from '../../shared/components/tinder-card.component';

interface SuggestionGroup {
  label: string;
  targetType: EquipmentTargetType;
  queries: string[];
}

@Component({
  selector: 'app-discover',
  standalone: true,
  imports: [FormsModule, RouterLink, TinderCardComponent],
  template: `
    <div class="discover-page">
      <header class="search-hero">
        <div class="hero-top">
          <div>
            <h1>PingMatch</h1>
            <p class="subtitle">Choisissez Bois ou Revêtements, puis décrivez votre besoin</p>
          </div>
          @if (hasSearched()) {
            <button type="button" class="btn-reset" (click)="clearSearch()">✕ Effacer</button>
          }
        </div>

        <div class="type-pills" role="tablist" aria-label="Type de matériel recherché">
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="targetType() === 'BLADE'"
            [class.active]="targetType() === 'BLADE'"
            (click)="setTargetType('BLADE')">
            🏓 Bois
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="targetType() === 'RUBBER'"
            [class.active]="targetType() === 'RUBBER'"
            (click)="setTargetType('RUBBER')">
            🔴 Revêtements
          </button>
        </div>

        <form class="google-bar" (ngSubmit)="runSearch()">
          <input
            type="search"
            name="q"
            [ngModel]="queryText()"
            (ngModelChange)="onQueryChange($event)"
            [placeholder]="searchPlaceholder()" />
          <button type="submit">Chercher</button>
        </form>

        @if (hasSearched()) {
          <button
            type="button"
            class="suggestions-toggle"
            (click)="showSuggestionsAfterSearch.set(!showSuggestionsAfterSearch())">
            💡 {{ showSuggestionsAfterSearch() ? 'Masquer les suggestions' : 'Voir d’autres suggestions ' + (targetType() === 'BLADE' ? 'de bois' : 'de revêtements') }}
          </button>
        }

        @if (!hasSearched() || showSuggestionsAfterSearch()) {
          <div class="suggestions-panel">
            <div class="suggestions-intro">
              Suggestions {{ targetType() === 'BLADE' ? 'Bois' : 'Revêtements' }} — touchez un exemple pour lancer :
            </div>
            @for (group of visibleSuggestionGroups(); track group.label) {
              <div class="suggestion-group">
                <div class="group-title">{{ group.label }}</div>
                <div class="examples">
                  @for (ex of group.queries; track ex) {
                    <button type="button" class="example-chip" (click)="applyExample(ex)">
                      {{ ex }}
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        }
      </header>

      @if (hint()) {
        <div class="hint-box">{{ hint() }}</div>
      }

      @if (error()) {
        <div class="error-box">{{ error() }}</div>
      }

      @if (authPrompt()) {
        <div class="auth-banner">
          <span>Connectez-vous pour enregistrer ce match dans votre historique.</span>
          <a routerLink="/account" class="auth-banner-link">Se connecter</a>
        </div>
      }

      @if (hasSearched()) {
        @if (loading()) {
          <div class="state-box">Analyse des {{ targetType() === 'BLADE' ? 'bois' : 'revêtements' }} en cours...</div>
        } @else {
          @if (currentCard(); as card) {
            <div class="deck-meta">
              <span>Fiche {{ currentIndex() + 1 }} / {{ cards().length }}</span>
              <button type="button" class="link-btn" (click)="restartDeck()">Tout revoir</button>
            </div>

            <app-tinder-card [card]="card" />

            <div class="swipe-bar">
              <button type="button" class="swipe-btn pass" (click)="passCurrent()" aria-label="Passer">
                ✕ Passer
              </button>
              <button type="button" class="swipe-btn like" (click)="likeCurrent()" aria-label="Enregistrer ce match">
                {{ auth.isLoggedIn() ? '♥ Match' : '🔒 Match' }}
              </button>
            </div>
          } @else {
            <div class="state-box">
              @if (cards().length === 0) {
                <p>Aucun {{ targetType() === 'BLADE' ? 'bois' : 'revêtement' }} ne correspond à cette recherche. Essayez d'autres mots-clés ou une suggestion ci-dessus.</p>
              } @else {
                <p>Vous avez parcouru toutes les fiches de cette recherche.</p>
                <button type="button" class="btn-retry" (click)="restartDeck()">Revoir les fiches</button>
              }
            </div>
          }
        }
      }

      @if (feedback()) {
        <div class="feedback-toast">{{ feedback() }}</div>
      }
    </div>
  `,
  styles: [`
    .discover-page {
      max-width: 540px;
      margin: 0 auto;
      padding: 12px 12px calc(var(--nav-height) + 28px);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .search-hero {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 14px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .hero-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 8px;
    }
    .search-hero h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 900;
      letter-spacing: -0.02em;
    }
    .subtitle {
      margin: 2px 0 0;
      font-size: 13px;
      color: var(--text-muted);
    }
    .btn-reset {
      min-height: 32px;
      padding: 0 10px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-muted);
      color: var(--text-muted);
      font-size: 12px;
      font-weight: 700;
      flex-shrink: 0;
    }
    .type-pills {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      background: var(--surface-muted);
      padding: 4px;
      border-radius: 12px;
      border: 1px solid var(--border);
    }
    .type-pills button {
      min-height: 40px;
      border-radius: 9px;
      border: none;
      background: transparent;
      font-size: 14px;
      font-weight: 700;
      color: var(--text-muted);
    }
    .type-pills button.active {
      background: var(--surface);
      color: var(--primary);
      box-shadow: var(--shadow-sm);
    }
    .google-bar {
      display: flex;
      gap: 6px;
    }
    .google-bar input {
      flex: 1;
      min-width: 0;
      min-height: 46px;
      padding: 8px 14px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-muted);
    }
    .google-bar button {
      min-height: 46px;
      padding: 0 16px;
      border-radius: 999px;
      border: none;
      background: var(--primary);
      color: #fff;
      font-weight: 700;
      font-size: 14px;
    }
    .suggestions-toggle {
      align-self: flex-start;
      background: none;
      border: none;
      padding: 2px 0;
      color: var(--primary);
      font-size: 13px;
      font-weight: 700;
    }
    .suggestions-panel {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding-top: 6px;
      border-top: 1px solid var(--border);
    }
    .suggestions-intro {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
    }
    .suggestion-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .group-title {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--brand-accent);
    }
    .examples {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .example-chip {
      border: 1px solid var(--border);
      background: var(--surface-muted);
      color: var(--text);
      font-size: 12px;
      padding: 6px 11px;
      border-radius: 999px;
      text-align: left;
      line-height: 1.3;
    }
    .example-chip:active {
      background: #eff6ff;
      border-color: var(--primary);
      color: var(--primary);
    }
    .hint-box {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1d4ed8;
      padding: 10px 12px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 600;
    }
    .auth-banner {
      background: #fff7ed;
      border: 1px solid #fed7aa;
      color: #9a3412;
      padding: 10px 12px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .auth-banner-link {
      flex-shrink: 0;
      background: var(--primary);
      color: #fff;
      text-decoration: none;
      padding: 7px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
    }
    .deck-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      font-weight: 600;
      color: var(--text-muted);
      padding: 0 4px;
    }
    .link-btn {
      background: none;
      border: none;
      color: var(--primary);
      font-weight: 700;
      font-size: 13px;
    }
    .swipe-bar {
      position: sticky;
      bottom: calc(var(--nav-height) + 10px);
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      padding-top: 4px;
    }
    .swipe-btn {
      min-height: 52px;
      border-radius: 14px;
      font-size: 16px;
      font-weight: 800;
      border: 1px solid transparent;
      box-shadow: var(--shadow-md);
    }
    .swipe-btn.pass {
      background: var(--surface);
      color: var(--danger);
      border-color: #fecaca;
    }
    .swipe-btn.like {
      background: var(--success);
      color: #fff;
    }
    .state-box {
      text-align: center;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 28px 16px;
      color: var(--text-muted);
    }
    .btn-retry {
      min-height: 44px;
      padding: 0 18px;
      border-radius: 12px;
      border: none;
      background: var(--primary);
      color: #fff;
      font-weight: 700;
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
    .feedback-toast {
      position: fixed;
      top: 16px;
      left: 50%;
      transform: translateX(-50%);
      background: #0f172a;
      color: #fff;
      padding: 8px 16px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 700;
      z-index: 900;
    }
  `],
})
export class DiscoverComponent {
  private readonly api = inject(EquipmentApiService);
  private readonly favorites = inject(FavoritesService);
  readonly auth = inject(AuthService);

  readonly suggestionGroups: SuggestionGroup[] = [
    {
      label: 'Composites & carbone',
      targetType: 'BLADE',
      queries: [
        'Bois carbone interne 86g contrôle topspin',
        'Bois carbone externe ALC OFF rapide bloc',
        'Bois OFF+ puissant mi-distance ZLC',
        'Bois Butterfly carbone contrôle rotation',
      ],
    },
    {
      label: 'Tout bois & toucher',
      targetType: 'BLADE',
      queries: [
        'Bois tout bois 5 plis Limba toucher',
        'Bois tout bois 7 plis OFF- bloc puissant',
        'Bois Hinoki rapide toucher doux',
      ],
    },
    {
      label: 'Polyvalent, léger & défense',
      targetType: 'BLADE',
      queries: [
        'Bois sans carbone moins de 85g contrôle toucher',
        'Bois polyvalent ALL+ pas trop rapide régulier',
        'Bois léger balsa 75g contrôle ALL',
        'Bois défensif DEF coupe contrôle',
      ],
    },
    {
      label: 'Backside offensif',
      targetType: 'RUBBER',
      queries: [
        'Backside offensif rotation rapide topspin',
        'Backside OFF+ vitesse puissance mi-distance',
        'Backside dur précis bloc contre-top',
      ],
    },
    {
      label: 'Backside polyvalent & collant',
      targetType: 'RUBBER',
      queries: [
        'Backside tolérant rejet haut pour sécuriser mon revers',
        'Backside non collant tendre 42° contrôle ALL+',
        'Backside collant dur chinois topspin rotation',
        'Backside contrôle régulier jeu complet ALL',
      ],
    },
    {
      label: 'Picots & Antitop',
      targetType: 'RUBBER',
      queries: [
        'Picot court offensif bloc frappe rapide',
        'Picot mi-long contrôle bloc gêne',
        'Picot long défensif OX contrôle',
        'Antitop défensif contrôle bloc',
      ],
    },
  ];

  readonly queryText = signal('');
  readonly targetType = signal<EquipmentTargetType>('BLADE');
  readonly hasSearched = signal(false);
  readonly showSuggestionsAfterSearch = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly hint = signal<string | null>(null);
  readonly authPrompt = signal(false);
  readonly cards = signal<EquipmentCardMatch[]>([]);
  readonly currentIndex = signal(0);
  readonly feedback = signal<string | null>(null);

  readonly searchPlaceholder = computed(() =>
    this.targetType() === 'BLADE'
      ? 'Ex : Bois carbone interne 86g contrôle topspin...'
      : 'Ex : Backside offensif rotation ou picot long OX...'
  );

  readonly visibleSuggestionGroups = computed(() => {
    const selected = this.targetType();
    return this.suggestionGroups.filter((g) => g.targetType === selected);
  });

  readonly currentCard = computed(() => {
    const list = this.cards();
    const idx = this.currentIndex();
    return idx >= 0 && idx < list.length ? list[idx] : null;
  });

  onQueryChange(value: string): void {
    this.queryText.set(value);
    if (this.hint()) this.hint.set(null);
    if (!value.trim() && this.hasSearched()) {
      this.clearSearch();
    }
  }

  setTargetType(type: EquipmentTargetType): void {
    if (this.targetType() === type) return;
    this.targetType.set(type);
    this.queryText.set('');
    this.hasSearched.set(false);
    this.showSuggestionsAfterSearch.set(false);
    this.cards.set([]);
    this.currentIndex.set(0);
    this.error.set(null);
    this.hint.set(null);
    this.authPrompt.set(false);
  }

  applyExample(example: string): void {
    this.queryText.set(example);
    this.showSuggestionsAfterSearch.set(false);
    this.runSearch();
  }

  clearSearch(): void {
    this.queryText.set('');
    this.hasSearched.set(false);
    this.showSuggestionsAfterSearch.set(false);
    this.cards.set([]);
    this.currentIndex.set(0);
    this.error.set(null);
    this.hint.set(null);
    this.authPrompt.set(false);
  }

  runSearch(): void {
    const trimmed = this.queryText().trim();
    if (!trimmed) {
      this.hint.set(
        this.targetType() === 'BLADE'
          ? 'Décrivez le bois recherché ou touchez une suggestion ci-dessus.'
          : 'Décrivez le revêtement recherché ou touchez une suggestion ci-dessus.'
      );
      this.hasSearched.set(false);
      this.cards.set([]);
      return;
    }

    this.hint.set(null);
    this.authPrompt.set(false);
    this.hasSearched.set(true);
    this.showSuggestionsAfterSearch.set(false);
    this.loading.set(true);
    this.error.set(null);

    this.api
      .discoverCards({
        query: trimmed,
        targetType: this.targetType(),
        limit: 20,
      })
      .subscribe({
        next: (results) => {
          this.cards.set(results);
          this.currentIndex.set(0);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Impossible de contacter le backend pour la recherche.');
          this.loading.set(false);
        },
      });
  }

  passCurrent(): void {
    this.authPrompt.set(false);
    this.currentIndex.update((i) => i + 1);
  }

  likeCurrent(): void {
    const card = this.currentCard();
    if (!card) return;
    if (!this.auth.isLoggedIn()) {
      this.authPrompt.set(true);
      this.showFeedback('Connectez-vous pour enregistrer ce match');
      return;
    }
    this.authPrompt.set(false);
    this.favorites.addMatch(card, this.queryText());
    this.showFeedback('Match ajouté à vos favoris');
    this.currentIndex.update((i) => i + 1);
  }

  restartDeck(): void {
    this.authPrompt.set(false);
    this.currentIndex.set(0);
  }

  private showFeedback(msg: string): void {
    this.feedback.set(msg);
    setTimeout(() => {
      if (this.feedback() === msg) this.feedback.set(null);
    }, 2200);
  }
}
