import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  EquipmentCardMatch,
  EquipmentTargetType,
  SimilarityModifier,
} from '../../core/models/equipment.models';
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
      <header class="search-hero" [class.compact]="hasSearched()">
        <div class="hero-top">
          <div class="hero-title-group">
            <h1>PingMatch</h1>
            @if (!hasSearched()) {
              <p class="subtitle">Choisissez Bois ou Revêtements, puis décrivez votre besoin</p>
            }
          </div>
          @if (hasSearched()) {
            <div class="type-pills inline" role="tablist" aria-label="Type de matériel recherché">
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
                🔴 Revêt.
              </button>
            </div>
            <button type="button" class="btn-reset" (click)="clearSearch()" aria-label="Effacer la recherche">✕</button>
          }
        </div>

        @if (!hasSearched()) {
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
        }

        @if (similarSource(); as sim) {
          <div class="similar-active-bar">
            <div class="similar-active-head">
              <span class="similar-active-title">🔁 Équivalents à « {{ sim.name }} »</span>
              <button type="button" class="similar-clear" (click)="clearSearch()" aria-label="Quitter le mode similaires">✕</button>
            </div>
            <div class="similar-mod-pills">
              <button type="button" [class.active]="similarModifier() === 'SIMILAR'" (click)="changeSimilarModifier('SIMILAR')">
                Équivalents
              </button>
              <button type="button" [class.active]="similarModifier() === 'MORE_CONTROL'" (click)="changeSimilarModifier('MORE_CONTROL')">
                🎯 + Contrôle
              </button>
              <button type="button" [class.active]="similarModifier() === 'FASTER'" (click)="changeSimilarModifier('FASTER')">
                ⚡ + Rapide
              </button>
              <button type="button" [class.active]="similarModifier() === 'LIGHTER'" (click)="changeSimilarModifier('LIGHTER')">
                🪶 + Léger
              </button>
            </div>
          </div>
        }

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
          <div class="compact-footer">
            <button
              type="button"
              class="suggestions-toggle"
              (click)="showSuggestionsAfterSearch.set(!showSuggestionsAfterSearch())">
              💡 {{ showSuggestionsAfterSearch() ? 'Masquer suggestions' : 'Autres suggestions' }}
            </button>
            @if (!loading() && currentCard()) {
              <span class="deck-counter">Fiche {{ currentIndex() + 1 }} / {{ cards().length }}</span>
            }
          </div>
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
            <div class="swipe-stage">
              <div
                class="swipe-card-wrap"
                [class.swiping]="isSwiping()"
                [class.fly-left]="flyDirection() === 'left'"
                [class.fly-right]="flyDirection() === 'right'"
                [style.transform]="cardTransform()"
                (touchstart)="onTouchStart($event)"
                (touchmove)="onTouchMove($event)"
                (touchend)="onTouchEnd()"
                (touchcancel)="onTouchCancel()">
                @if (swipeHint() === 'like') {
                  <div class="swipe-stamp like" [style.opacity]="swipeStampOpacity()">♥ MATCH</div>
                } @else if (swipeHint() === 'pass') {
                  <div class="swipe-stamp pass" [style.opacity]="swipeStampOpacity()">✕ PASSER</div>
                }
                <app-tinder-card [card]="card" />
              </div>
            </div>

            <div class="swipe-bar">
              <button
                type="button"
                class="swipe-btn undo"
                [disabled]="!canGoBack()"
                (click)="goBack()"
                aria-label="Revenir à la fiche précédente"
                title="Revenir à la fiche précédente">
                ↩ Retour
              </button>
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
                <div class="end-actions">
                  @if (canGoBack()) {
                    <button type="button" class="btn-back-end" (click)="goBack()">↩ Fiche précédente</button>
                  }
                  <button type="button" class="btn-retry" (click)="restartDeck()">Revoir les fiches</button>
                </div>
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
      padding: 8px 10px calc(var(--nav-height) + 74px);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .search-hero {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 11px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .search-hero.compact {
      padding: 9px 10px;
      gap: 6px;
    }
    .hero-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .hero-title-group {
      min-width: 0;
    }
    .search-hero h1 {
      margin: 0;
      font-size: 19px;
      font-weight: 900;
      letter-spacing: -0.02em;
      line-height: 1.1;
    }
    .search-hero.compact h1 {
      font-size: 16px;
    }
    .subtitle {
      margin: 2px 0 0;
      font-size: 12px;
      color: var(--text-muted);
    }
    .btn-reset {
      min-width: 30px;
      min-height: 30px;
      padding: 0 8px;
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
      gap: 4px;
      background: var(--surface-muted);
      padding: 3px;
      border-radius: 10px;
      border: 1px solid var(--border);
    }
    .type-pills.inline {
      flex: 1;
      max-width: 210px;
      padding: 2px;
      border-radius: 9px;
    }
    .type-pills button {
      min-height: 34px;
      border-radius: 8px;
      border: none;
      background: transparent;
      font-size: 13px;
      font-weight: 700;
      color: var(--text-muted);
      padding: 0 8px;
    }
    .type-pills.inline button {
      min-height: 28px;
      font-size: 12px;
      padding: 0 6px;
    }
    .type-pills button.active {
      background: var(--surface);
      color: var(--primary);
      box-shadow: var(--shadow-sm);
    }
    .similar-active-bar {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-radius: 11px;
      padding: 7px 9px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .similar-active-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .similar-active-title {
      font-size: 12px;
      font-weight: 800;
      color: #1e40af;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .similar-clear {
      min-width: 24px;
      min-height: 24px;
      border-radius: 999px;
      border: 1px solid #93c5fd;
      background: #fff;
      color: #1e40af;
      font-size: 11px;
      font-weight: 800;
      flex-shrink: 0;
    }
    .similar-mod-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .similar-mod-pills button {
      min-height: 28px;
      padding: 2px 9px;
      border-radius: 999px;
      border: 1px solid #93c5fd;
      background: #fff;
      color: #1e40af;
      font-size: 11.5px;
      font-weight: 700;
    }
    .similar-mod-pills button.active {
      background: var(--primary);
      border-color: var(--primary);
      color: #fff;
    }
    .google-bar {
      display: flex;
      gap: 6px;
    }
    .google-bar input {
      flex: 1;
      min-width: 0;
      min-height: 38px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-muted);
      font-size: 14px;
    }
    .google-bar button {
      min-height: 38px;
      padding: 0 14px;
      border-radius: 999px;
      border: none;
      background: var(--primary);
      color: #fff;
      font-weight: 700;
      font-size: 13px;
    }
    .compact-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .deck-counter {
      font-size: 12px;
      font-weight: 700;
      color: var(--text-muted);
    }
    .suggestions-toggle {
      align-self: flex-start;
      background: none;
      border: none;
      padding: 0;
      color: var(--primary);
      font-size: 12px;
      font-weight: 700;
    }
    .suggestions-panel {
      display: flex;
      flex-direction: column;
      gap: 7px;
      padding-top: 6px;
      border-top: 1px solid var(--border);
    }
    .suggestions-intro {
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
    }
    .suggestion-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .group-title {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--brand-accent);
    }
    .examples {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .example-chip {
      border: 1px solid var(--border);
      background: var(--surface-muted);
      color: var(--text);
      font-size: 11.5px;
      padding: 4px 9px;
      border-radius: 999px;
      text-align: left;
      line-height: 1.25;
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
    .swipe-stage {
      overflow-x: hidden;
      padding: 2px 0;
    }
    .swipe-card-wrap {
      position: relative;
      touch-action: pan-y;
      will-change: transform;
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease;
    }
    .swipe-card-wrap.swiping {
      transition: none;
    }
    .swipe-card-wrap.fly-left {
      transform: translate3d(-115%, 0, 0) rotate(-9deg) !important;
      opacity: 0;
      transition: transform 0.17s ease-in, opacity 0.17s ease-in;
    }
    .swipe-card-wrap.fly-right {
      transform: translate3d(115%, 0, 0) rotate(9deg) !important;
      opacity: 0;
      transition: transform 0.17s ease-in, opacity 0.17s ease-in;
    }
    .swipe-stamp {
      position: absolute;
      top: 18px;
      z-index: 20;
      pointer-events: none;
      padding: 5px 12px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.06em;
      border: 2.5px solid currentColor;
      background: rgba(255, 255, 255, 0.92);
      box-shadow: var(--shadow-md);
    }
    .swipe-stamp.like {
      left: 14px;
      color: var(--success);
      transform: rotate(-10deg);
    }
    .swipe-stamp.pass {
      right: 14px;
      color: var(--danger);
      transform: rotate(10deg);
    }
    .swipe-bar {
      position: sticky;
      bottom: calc(var(--nav-height) + 8px);
      display: grid;
      grid-template-columns: auto 1fr 1fr;
      gap: 8px;
      padding-top: 2px;
      z-index: 50;
    }
    .swipe-btn {
      min-height: 44px;
      border-radius: 12px;
      font-size: 14.5px;
      font-weight: 800;
      border: 1px solid transparent;
      box-shadow: var(--shadow-md);
    }
    .swipe-btn.undo {
      padding: 0 12px;
      background: var(--surface);
      color: var(--text);
      border-color: var(--border);
      font-size: 13.5px;
    }
    .swipe-btn.undo:disabled {
      opacity: 0.42;
      box-shadow: none;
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
    .end-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
    }
    .btn-back-end {
      min-height: 44px;
      padding: 0 16px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--surface-muted);
      color: var(--text);
      font-weight: 700;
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
export class DiscoverComponent implements OnInit {
  private readonly api = inject(EquipmentApiService);
  private readonly favorites = inject(FavoritesService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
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
  readonly similarSource = signal<{ id: string; name: string; targetType: EquipmentTargetType } | null>(null);
  readonly similarModifier = signal<SimilarityModifier>('SIMILAR');
  readonly hasSearched = signal(false);
  readonly showSuggestionsAfterSearch = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly hint = signal<string | null>(null);
  readonly authPrompt = signal(false);
  readonly cards = signal<EquipmentCardMatch[]>([]);
  readonly currentIndex = signal(0);
  readonly feedback = signal<string | null>(null);

  // Lightweight horizontal touch swipe state
  readonly swipeOffsetX = signal(0);
  readonly isSwiping = signal(false);
  readonly flyDirection = signal<'left' | 'right' | null>(null);
  private touchStartX = 0;
  private touchStartY = 0;
  private touchLockAxis: 'x' | 'y' | null = null;
  private readonly swipeThresholdPx = 85;

  readonly canGoBack = computed(() => this.currentIndex() > 0 && this.cards().length > 0);
  readonly cardTransform = computed(() => {
    const dx = this.swipeOffsetX();
    if (dx === 0) return '';
    const rot = Math.max(-10, Math.min(10, dx * 0.045));
    return `translate3d(${dx}px, 0, 0) rotate(${rot}deg)`;
  });
  readonly swipeHint = computed<'like' | 'pass' | null>(() => {
    const dx = this.swipeOffsetX();
    if (dx > 28) return 'like';
    if (dx < -28) return 'pass';
    return null;
  });
  readonly swipeStampOpacity = computed(() => {
    const abs = Math.abs(this.swipeOffsetX());
    return Math.min(1, Math.max(0, (abs - 28) / (this.swipeThresholdPx - 28)));
  });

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

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const similarTo = params.get('similarTo');
      const typeParam = params.get('targetType');
      if (similarTo && (typeParam === 'BLADE' || typeParam === 'RUBBER')) {
        const modParam = params.get('modifier') as SimilarityModifier | null;
        const modifier: SimilarityModifier =
          modParam === 'MORE_CONTROL' || modParam === 'FASTER' || modParam === 'LIGHTER'
            ? modParam
            : 'SIMILAR';
        const name = params.get('name') || 'ce matériel';
        this.targetType.set(typeParam);
        this.similarSource.set({ id: similarTo, name, targetType: typeParam });
        this.similarModifier.set(modifier);
        this.queryText.set('');
        this.runSimilarSearch(typeParam, similarTo, modifier);
      }
    });
  }

  changeSimilarModifier(modifier: SimilarityModifier): void {
    const src = this.similarSource();
    if (!src) return;
    this.similarModifier.set(modifier);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        similarTo: src.id,
        targetType: src.targetType,
        name: src.name,
        modifier,
      },
      replaceUrl: true,
    });
  }

  private runSimilarSearch(targetType: EquipmentTargetType, sourceId: string, modifier: SimilarityModifier): void {
    this.hint.set(null);
    this.authPrompt.set(false);
    this.hasSearched.set(true);
    this.showSuggestionsAfterSearch.set(false);
    this.loading.set(true);
    this.error.set(null);

    this.api.findSimilarCards(targetType, sourceId, modifier, 20).subscribe({
      next: (results) => {
        this.cards.set(results);
        this.currentIndex.set(0);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les modèles similaires.');
        this.loading.set(false);
      },
    });
  }

  onQueryChange(value: string): void {
    this.queryText.set(value);
    if (this.hint()) this.hint.set(null);
    if (!value.trim() && this.hasSearched() && !this.similarSource()) {
      this.clearSearch();
    }
  }

  setTargetType(type: EquipmentTargetType): void {
    if (this.targetType() === type && !this.similarSource()) return;
    this.targetType.set(type);
    this.clearSearch();
  }

  applyExample(example: string): void {
    this.clearSimilarParams();
    this.queryText.set(example);
    this.showSuggestionsAfterSearch.set(false);
    this.runSearch();
  }

  clearSearch(): void {
    this.clearSimilarParams();
    this.queryText.set('');
    this.hasSearched.set(false);
    this.showSuggestionsAfterSearch.set(false);
    this.cards.set([]);
    this.currentIndex.set(0);
    this.error.set(null);
    this.hint.set(null);
    this.authPrompt.set(false);
  }

  private clearSimilarParams(): void {
    if (this.similarSource()) {
      this.similarSource.set(null);
      this.similarModifier.set('SIMILAR');
      this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    }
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

    this.clearSimilarParams();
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

  goBack(): void {
    if (!this.canGoBack()) return;
    this.resetSwipeState();
    this.authPrompt.set(false);
    this.currentIndex.update((i) => Math.max(0, i - 1));
    this.showFeedback('↩ Retour à la fiche précédente');
  }

  onTouchStart(event: TouchEvent): void {
    if (event.touches.length !== 1 || this.flyDirection() !== null) return;
    const t = event.touches[0];
    this.touchStartX = t.clientX;
    this.touchStartY = t.clientY;
    this.touchLockAxis = null;
    this.isSwiping.set(false);
  }

  onTouchMove(event: TouchEvent): void {
    if (event.touches.length !== 1 || this.flyDirection() !== null) return;
    const t = event.touches[0];
    const dx = t.clientX - this.touchStartX;
    const dy = t.clientY - this.touchStartY;

    if (this.touchLockAxis === null) {
      if (Math.hypot(dx, dy) < 10) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) {
        this.touchLockAxis = 'x';
        this.isSwiping.set(true);
      } else {
        this.touchLockAxis = 'y';
        return;
      }
    }

    if (this.touchLockAxis === 'x') {
      if (event.cancelable) event.preventDefault();
      // Gentle resistance beyond 150px
      const clamped = Math.abs(dx) <= 150 ? dx : Math.sign(dx) * (150 + (Math.abs(dx) - 150) * 0.35);
      this.swipeOffsetX.set(clamped);
    }
  }

  onTouchEnd(): void {
    if (this.touchLockAxis !== 'x') {
      this.resetSwipeState();
      return;
    }
    const dx = this.swipeOffsetX();
    this.isSwiping.set(false);
    this.touchLockAxis = null;

    if (dx >= this.swipeThresholdPx) {
      if (!this.auth.isLoggedIn()) {
        this.swipeOffsetX.set(0);
        this.likeCurrent();
        return;
      }
      this.flyDirection.set('right');
      setTimeout(() => {
        this.likeCurrent();
        this.resetSwipeState();
      }, 170);
      return;
    }

    if (dx <= -this.swipeThresholdPx) {
      this.flyDirection.set('left');
      setTimeout(() => {
        this.passCurrent();
        this.resetSwipeState();
      }, 170);
      return;
    }

    this.swipeOffsetX.set(0);
  }

  onTouchCancel(): void {
    this.resetSwipeState();
  }

  private resetSwipeState(): void {
    this.swipeOffsetX.set(0);
    this.isSwiping.set(false);
    this.flyDirection.set(null);
    this.touchLockAxis = null;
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
    const sim = this.similarSource();
    const savedQuery = sim ? this.formatSimilarLabel(sim.name, this.similarModifier()) : this.queryText();
    this.favorites.addMatch(card, savedQuery);
    this.showFeedback('Match ajouté à vos favoris');
    this.currentIndex.update((i) => i + 1);
  }

  private formatSimilarLabel(name: string, modifier: SimilarityModifier): string {
    const suffix =
      modifier === 'MORE_CONTROL'
        ? ' (+ Contrôle)'
        : modifier === 'FASTER'
          ? ' (+ Rapide)'
          : modifier === 'LIGHTER'
            ? ' (+ Léger)'
            : '';
    return `Similaires à ${name}${suffix}`;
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
