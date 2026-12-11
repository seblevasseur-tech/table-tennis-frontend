import { Injectable, effect, inject, signal } from '@angular/core';
import { EquipmentCardMatch, EquipmentTargetType, SavedMatchEntry } from '../models/equipment.models';
import { EquipmentApiService } from './api.service';
import { AuthService } from './auth.service';

const STORAGE_KEY = 'pingmatch_saved_matches_v1';

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly api = inject(EquipmentApiService);
  private readonly auth = inject(AuthService);

  private readonly entriesSignal = signal<SavedMatchEntry[]>([]);
  readonly entries = this.entriesSignal.asReadonly();

  constructor() {
    effect(
      () => {
        if (this.auth.isLoggedIn()) {
          this.refreshFromServer();
        } else {
          this.entriesSignal.set([]);
        }
      },
      { allowSignalWrites: true }
    );
  }

  refreshFromServer(): void {
    this.api.listMyMatches().subscribe({
      next: (list) => this.entriesSignal.set(list),
      error: () => {},
    });
  }

  findMatchEntry(targetType: EquipmentTargetType, targetId: string | null | undefined): SavedMatchEntry | undefined {
    if (!targetId) return undefined;
    return this.entriesSignal().find(
      (e) =>
        e.card.targetType === targetType &&
        (e.card.blade?.id === targetId || e.card.rubber?.id === targetId)
    );
  }

  isMatched(targetType: EquipmentTargetType, targetId: string | null | undefined): boolean {
    return this.findMatchEntry(targetType, targetId) !== undefined;
  }

  addFromCatalog(params: {
    targetType: EquipmentTargetType;
    targetId: string;
    searchQuery?: string;
    highlights?: string[];
    onSuccess?: () => void;
    onError?: () => void;
  }): void {
    if (!this.auth.isLoggedIn() || !params.targetId) return;
    this.api
      .saveMatch({
        searchQuery: (params.searchQuery || 'Ajouté depuis le catalogue').trim(),
        targetType: params.targetType,
        targetId: params.targetId,
        matchPercentage: 100,
        matchedHighlights: params.highlights?.length ? params.highlights : ['Catalogue'],
      })
      .subscribe({
        next: (saved) => {
          const exists = this.entriesSignal().some((e) => e.id === saved.id);
          if (!exists) {
            this.entriesSignal.set([saved, ...this.entriesSignal()]);
          }
          params.onSuccess?.();
        },
        error: () => {
          params.onError?.();
        },
      });
  }

  addMatch(card: EquipmentCardMatch, searchQuery: string): void {
    const equipId = card.blade?.id ?? card.rubber?.id ?? '';
    const cleanQuery = (searchQuery || '').trim();

    if (this.auth.isLoggedIn() && equipId) {
      this.api
        .saveMatch({
          searchQuery: cleanQuery,
          targetType: card.targetType,
          targetId: equipId,
          matchPercentage: card.matchInfo.matchPercentage,
          matchedHighlights: card.matchInfo.matchedHighlights,
        })
        .subscribe({
          next: (saved) => {
            const exists = this.entriesSignal().some((e) => e.id === saved.id);
            if (!exists) {
              this.entriesSignal.set([saved, ...this.entriesSignal()]);
            }
          },
        });
      return;
    }

    const existing = this.entriesSignal();
    const duplicate = existing.some(
      (e) =>
        e.searchQuery === cleanQuery &&
        (e.card.blade?.id ?? e.card.rubber?.id) === equipId
    );
    if (duplicate) return;

    const entry: SavedMatchEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      searchQuery: cleanQuery,
      savedAt: new Date().toISOString(),
      card,
    };
    const next = [entry, ...existing];
    this.entriesSignal.set(next);
    this.persist(next);
  }

  removeMatch(entryId: string): void {
    if (this.auth.isLoggedIn()) {
      this.api.deleteMatch(entryId).subscribe({
        next: () => {
          this.entriesSignal.set(this.entriesSignal().filter((e) => e.id !== entryId));
        },
      });
      return;
    }

    const next = this.entriesSignal().filter((e) => e.id !== entryId);
    this.entriesSignal.set(next);
    this.persist(next);
  }

  private loadFromStorage(): SavedMatchEntry[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedMatchEntry[]) : [];
    } catch {
      return [];
    }
  }

  private persist(entries: SavedMatchEntry[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors
    }
  }
}
