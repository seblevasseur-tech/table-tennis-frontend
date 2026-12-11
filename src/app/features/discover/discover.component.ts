import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EquipmentCardMatch, EquipmentTargetType } from '../../core/models/equipment.models';
import { EquipmentApiService } from '../../core/services/api.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { TinderCardComponent } from '../../shared/components/tinder-card.component';

@Component({
  selector: 'app-discover',
  standalone: true,
  imports: [FormsModule, TinderCardComponent],
  template: `
    <div class="discover-page">
      <header class="search-hero">
        <h1>PingMatch</h1>
        <p class="subtitle">Recherche libre sur données fiables & avis d'experts</p>

        <form class="google-bar" (ngSubmit)="runSearch()">
          <input
            type="search"
            name="q"
            [ngModel]="queryText()"
            (ngModelChange)="queryText.set($event)"
            placeholder="Ex : Bois carbone interne 86g contrôle topspin..." />
          <button type="submit">Chercher</button>
        </form>

        <div class="type-pills">
          <button type="button" [class.active]="targetType() === ''" (click)="setTargetType('')">Tout</button>
          <button type="button" [class.active]="targetType() === 'BLADE'" (click)="setTargetType('BLADE')">Bois</button>
          <button type="button" [class.active]="targetType() === 'RUBBER'" (click)="setTargetType('RUBBER')">Revêtements</button>
        </div>

        <div class="examples">
          @for (ex of exampleQueries; track ex) {
            <button type="button" class="example-chip" (click)="applyExample(ex)">{{ ex }}</button>
          }
        </div>
      </header>

      @if (error()) {
        <div class="error-box">{{ error() }}</div>
      }

      @if (loading()) {
        <div class="state-box">Analyse de la base en cours...</div>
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
              ♥ Match
            </button>
          </div>
        } @else {
          <div class="state-box">
            <p>Vous avez parcouru toutes les fiches de cette recherche.</p>
            <button type="button" class="btn-retry" (click)="runSearch()">Relancer la recherche</button>
          </div>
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
    .search-hero h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 900;
      letter-spacing: -0.02em;
    }
    .subtitle {
      margin: -4px 0 0;
      font-size: 13px;
      color: var(--text-muted);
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
    .type-pills {
      display: flex;
      gap: 6px;
    }
    .type-pills button {
      flex: 1;
      min-height: 36px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface-muted);
      font-size: 13px;
      font-weight: 700;
      color: var(--text-muted);
    }
    .type-pills button.active {
      background: #eff6ff;
      border-color: var(--primary);
      color: var(--primary);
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
      padding: 5px 10px;
      border-radius: 999px;
      text-align: left;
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
export class DiscoverComponent implements OnInit {
  private readonly api = inject(EquipmentApiService);
  private readonly favorites = inject(FavoritesService);

  readonly exampleQueries = [
    'Bois carbone interne 86g contrôle topspin',
    'Bois tout bois 5 plis Limba toucher',
    'Picot long défensif OX contrôle',
    'Backside offensif rotation rapide',
  ];

  readonly queryText = signal('');
  readonly targetType = signal<EquipmentTargetType | ''>('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly cards = signal<EquipmentCardMatch[]>([]);
  readonly currentIndex = signal(0);
  readonly feedback = signal<string | null>(null);

  readonly currentCard = computed(() => {
    const list = this.cards();
    const idx = this.currentIndex();
    return idx >= 0 && idx < list.length ? list[idx] : null;
  });

  ngOnInit(): void {
    this.runSearch();
  }

  setTargetType(type: EquipmentTargetType | ''): void {
    this.targetType.set(type);
    this.runSearch();
  }

  applyExample(example: string): void {
    this.queryText.set(example);
    this.targetType.set('');
    this.runSearch();
  }

  runSearch(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .discoverCards({
        query: this.queryText(),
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
    this.currentIndex.update((i) => i + 1);
  }

  likeCurrent(): void {
    const card = this.currentCard();
    if (!card) return;
    this.favorites.addMatch(card, this.queryText());
    this.showFeedback('Match ajouté à vos favoris');
    this.currentIndex.update((i) => i + 1);
  }

  restartDeck(): void {
    this.currentIndex.set(0);
  }

  private showFeedback(msg: string): void {
    this.feedback.set(msg);
    setTimeout(() => {
      if (this.feedback() === msg) this.feedback.set(null);
    }, 2000);
  }
}
