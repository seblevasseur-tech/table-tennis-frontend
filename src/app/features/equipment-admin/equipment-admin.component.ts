import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  BladeConstruction,
  BladeDetail,
  BladeSummary,
  CATEGORY_OPTIONS,
  CONSTRUCTION_OPTIONS,
  CatalogTab,
  EXPERT_AUTHOR_TYPE_OPTIONS,
  EquipmentCategory,
  EquipmentTargetType,
  PRO_GRIP_OPTIONS,
  PRO_PLAYING_STYLE_OPTIONS,
  PageResult,
  ProEquipmentSlot,
  ProGender,
  ProGrip,
  ProPlayerDetail,
  ProPlayerSummary,
  ProPlayingStyle,
  RUBBER_TYPE_OPTIONS,
  ReviewAuthorType,
  ReviewDto,
  RubberDetail,
  RubberSummary,
  RubberType,
  SimilarityModifier,
  formatAuthorType,
  formatCategory,
  formatConstruction,
  formatDominantHand,
  formatProGrip,
  formatProPlayingStyle,
  formatRubberType,
} from '../../core/models/equipment.models';
import { EquipmentApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { ShareService } from '../../core/services/share.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

interface MetadataEntry {
  key: string;
  value: string;
}

@Component({
  selector: 'app-equipment-admin',
  standalone: true,
  imports: [FormsModule, ConfirmDialogComponent],
  templateUrl: './equipment-admin.component.html',
  styleUrl: './equipment-admin.component.scss',
})
export class EquipmentAdminComponent implements OnInit {
  private readonly api = inject(EquipmentApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly shareService = inject(ShareService);
  readonly favorites = inject(FavoritesService);
  readonly auth = inject(AuthService);
  readonly canEdit = this.auth.isReviewer;

  readonly categoryOptions = CATEGORY_OPTIONS;
  readonly constructionOptions = CONSTRUCTION_OPTIONS;
  readonly rubberTypeOptions = RUBBER_TYPE_OPTIONS;
  readonly proStyleOptions = PRO_PLAYING_STYLE_OPTIONS;
  readonly proGripOptions = PRO_GRIP_OPTIONS;
  readonly expertAuthorOptions = EXPERT_AUTHOR_TYPE_OPTIONS;
  readonly pageSizeOptions = [10, 20, 50, 100];
  readonly reviewPromptChips = [
    '- Toucher / sensations : ',
    '- Points forts : ',
    '- Points faibles : ',
    '- Idéal pour : ',
  ];

  readonly formatCategory = formatCategory;
  readonly formatConstruction = formatConstruction;
  readonly formatRubberType = formatRubberType;
  readonly formatAuthorType = formatAuthorType;
  readonly formatProPlayingStyle = formatProPlayingStyle;
  readonly formatProGrip = formatProGrip;
  readonly formatDominantHand = formatDominantHand;

  // Mode & filters
  readonly activeTab = signal<CatalogTab>('BLADE');
  readonly showFilters = signal(false);
  readonly queryText = signal('');
  readonly selectedBrand = signal('');
  readonly selectedCategory = signal<EquipmentCategory | ''>('');
  readonly selectedConstruction = signal<BladeConstruction | ''>('');
  readonly selectedRubberType = signal<RubberType | ''>('');
  readonly selectedPlayerGender = signal<ProGender>('MALE');
  readonly selectedPlayerStyle = signal<ProPlayingStyle | ''>('');
  readonly selectedPlayerGrip = signal<ProGrip | ''>('');
  readonly selectedCountry = signal('');
  readonly page = signal(0);
  readonly pageSize = signal(20);

  // List state
  readonly loadingList = signal(false);
  readonly listError = signal<string | null>(null);
  readonly brands = signal<string[]>([]);
  readonly countries = signal<string[]>([]);
  readonly bladePage = signal<PageResult<BladeSummary> | null>(null);
  readonly rubberPage = signal<PageResult<RubberSummary> | null>(null);
  readonly playerPage = signal<PageResult<ProPlayerSummary> | null>(null);

  // Editor / Detail state
  readonly loadingDetail = signal(false);
  readonly saving = signal(false);
  readonly editorError = signal<string | null>(null);
  readonly toastMessage = signal<string | null>(null);

  readonly editingBlade = signal<BladeDetail | null>(null);
  readonly editingRubber = signal<RubberDetail | null>(null);
  readonly selectedPlayer = signal<ProPlayerDetail | null>(null);
  readonly metadataRows = signal<MetadataEntry[]>([]);
  readonly manufacturerReview = signal<ReviewDto | null>(null);
  readonly expertReviews = signal<ReviewDto[]>([]);
  readonly initialSnapshot = signal<string>('');

  // Inline add helpers
  newMetaKey = '';
  newMetaValue = '';
  newPlyValue = '';
  newHandleOrThickness = '';

  // Unsaved confirmation modal
  readonly confirmOpen = signal(false);
  private pendingAction: (() => void) | null = null;

  readonly isEditorOpen = computed(
    () => this.editingBlade() !== null || this.editingRubber() !== null || this.selectedPlayer() !== null
  );

  readonly currentTotalElements = computed(() => {
    if (this.activeTab() === 'BLADE') return this.bladePage()?.totalElements ?? 0;
    if (this.activeTab() === 'RUBBER') return this.rubberPage()?.totalElements ?? 0;
    return this.playerPage()?.totalElements ?? 0;
  });

  readonly currentTotalPages = computed(() => {
    if (this.activeTab() === 'BLADE') return this.bladePage()?.totalPages ?? 0;
    if (this.activeTab() === 'RUBBER') return this.rubberPage()?.totalPages ?? 0;
    return this.playerPage()?.totalPages ?? 0;
  });

  readonly activeFilterCount = computed(() => {
    let count = 0;
    if (this.activeTab() === 'PLAYER') {
      if (this.selectedPlayerStyle()) count++;
      if (this.selectedPlayerGrip()) count++;
      if (this.selectedCountry()) count++;
      return count;
    }
    if (this.selectedBrand()) count++;
    if (this.selectedCategory()) count++;
    if (this.activeTab() === 'BLADE' && this.selectedConstruction()) count++;
    if (this.activeTab() === 'RUBBER' && this.selectedRubberType()) count++;
    return count;
  });

  readonly isDirty = computed(() => {
    if (!this.canEdit() || this.selectedPlayer() !== null || !this.isEditorOpen()) return false;
    return this.computeCurrentSnapshot() !== this.initialSnapshot();
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const tabParam = qp.get('tab');
    const playerSlug = qp.get('player');

    if (tabParam === 'players' || playerSlug) {
      this.activeTab.set('PLAYER');
      const genderParam = qp.get('gender')?.toUpperCase();
      if (genderParam === 'FEMALE' || genderParam === 'MALE') {
        this.selectedPlayerGender.set(genderParam);
      }
      this.loadCountries();
      this.loadList();
      if (playerSlug) {
        this.selectPlayer(playerSlug, false);
      }
      return;
    }
    if (tabParam === 'rubbers') {
      this.activeTab.set('RUBBER');
    }

    this.loadBrands();
    this.loadList();
  }

  resolveImage(path: string | null | undefined): string {
    return this.api.resolveImageUrl(path);
  }

  // ---------- Tab, Filters & Pagination (guarded by isDirty) ----------

  requestTabSwitch(tab: CatalogTab): void {
    if (tab === this.activeTab()) return;
    this.runWithDirtyGuard(() => {
      this.clearEditorState();
      this.activeTab.set(tab);
      this.queryText.set('');
      this.selectedBrand.set('');
      this.selectedCategory.set('');
      this.selectedConstruction.set('');
      this.selectedRubberType.set('');
      this.selectedPlayerStyle.set('');
      this.selectedPlayerGrip.set('');
      this.selectedCountry.set('');
      this.page.set(0);
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: tab === 'PLAYER' ? { tab: 'players', gender: this.selectedPlayerGender() } : {},
        replaceUrl: true,
      });
      if (tab === 'PLAYER') {
        this.loadCountries();
      } else {
        this.loadBrands();
      }
      this.loadList();
    });
  }

  switchPlayerGender(gender: ProGender): void {
    if (gender === this.selectedPlayerGender()) return;
    this.selectedPlayerGender.set(gender);
    this.selectedPlayer.set(null);
    this.page.set(0);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: 'players', gender },
      replaceUrl: true,
    });
    this.loadList();
  }

  onSearchSubmit(): void {
    this.page.set(0);
    this.loadList();
  }

  onFilterChange(): void {
    this.page.set(0);
    this.loadList();
  }

  resetFilters(): void {
    this.queryText.set('');
    this.selectedBrand.set('');
    this.selectedCategory.set('');
    this.selectedConstruction.set('');
    this.selectedRubberType.set('');
    this.selectedPlayerStyle.set('');
    this.selectedPlayerGrip.set('');
    this.selectedCountry.set('');
    this.page.set(0);
    this.loadList();
  }

  onPageSizeChange(newSize: number): void {
    const parsed = Number(newSize);
    if (!parsed || parsed === this.pageSize()) return;
    this.runWithDirtyGuard(() => {
      this.pageSize.set(parsed);
      this.page.set(0);
      this.loadList();
    });
  }

  goToPage(nextPage: number): void {
    const total = this.currentTotalPages();
    if (nextPage < 0 || (total > 0 && nextPage >= total)) return;
    this.runWithDirtyGuard(() => {
      this.page.set(nextPage);
      this.loadList();
    });
  }

  // ---------- Load Data ----------

  private loadBrands(): void {
    if (this.activeTab() === 'PLAYER') return;
    const req$ = this.activeTab() === 'BLADE' ? this.api.getBladeBrands() : this.api.getRubberBrands();
    req$.subscribe({
      next: (list) => this.brands.set(list),
      error: () => this.brands.set([]),
    });
  }

  private loadCountries(): void {
    if (this.countries().length > 0) return;
    this.api.getProPlayerCountries().subscribe({
      next: (list) => this.countries.set(list),
      error: () => this.countries.set([]),
    });
  }

  loadList(): void {
    this.loadingList.set(true);
    this.listError.set(null);
    if (this.activeTab() === 'BLADE') {
      this.api
        .searchBlades({
          query: this.queryText(),
          brand: this.selectedBrand(),
          category: this.selectedCategory(),
          construction: this.selectedConstruction(),
          page: this.page(),
          size: this.pageSize(),
        })
        .subscribe({
          next: (res) => {
            this.bladePage.set(res);
            this.loadingList.set(false);
          },
          error: () => {
            this.listError.set('Impossible de charger la liste des bois. Vérifiez que le backend est démarré.');
            this.loadingList.set(false);
          },
        });
    } else if (this.activeTab() === 'RUBBER') {
      this.api
        .searchRubbers({
          query: this.queryText(),
          brand: this.selectedBrand(),
          type: this.selectedRubberType(),
          category: this.selectedCategory(),
          page: this.page(),
          size: this.pageSize(),
        })
        .subscribe({
          next: (res) => {
            this.rubberPage.set(res);
            this.loadingList.set(false);
          },
          error: () => {
            this.listError.set('Impossible de charger la liste des revêtements. Vérifiez que le backend est démarré.');
            this.loadingList.set(false);
          },
        });
    } else {
      this.api
        .searchProPlayers({
          q: this.queryText(),
          gender: this.selectedPlayerGender(),
          style: this.selectedPlayerStyle(),
          grip: this.selectedPlayerGrip(),
          country: this.selectedCountry(),
          page: this.page(),
          size: this.pageSize(),
        })
        .subscribe({
          next: (res) => {
            this.playerPage.set(res);
            this.loadingList.set(false);
          },
          error: () => {
            this.listError.set('Impossible de charger la liste des joueurs pros.');
            this.loadingList.set(false);
          },
        });
    }
  }

  // ---------- Select / Create / Close ----------

  selectBlade(id: string): void {
    if (this.editingBlade()?.id === id) return;
    this.runWithDirtyGuard(() => {
      this.loadingDetail.set(true);
      this.editorError.set(null);
      this.api.getBladeDetail(id).subscribe({
        next: (detail) => {
          this.openBladeEditor(detail);
          this.loadingDetail.set(false);
        },
        error: () => {
          this.editorError.set('Erreur lors du chargement du bois.');
          this.loadingDetail.set(false);
        },
      });
    });
  }

  selectPlayer(slug: string, syncUrl = true): void {
    if (this.selectedPlayer()?.slug === slug) return;
    this.runWithDirtyGuard(() => {
      this.editingBlade.set(null);
      this.editingRubber.set(null);
      this.loadingDetail.set(true);
      this.editorError.set(null);
      this.api.getProPlayerBySlug(slug).subscribe({
        next: (detail) => {
          this.selectedPlayer.set(detail);
          if (detail.gender === 'MALE' || detail.gender === 'FEMALE') {
            if (detail.gender !== this.selectedPlayerGender()) {
              this.selectedPlayerGender.set(detail.gender);
              this.loadList();
            }
          }
          this.loadingDetail.set(false);
          if (syncUrl) {
            this.router.navigate([], {
              relativeTo: this.route,
              queryParams: { tab: 'players', gender: this.selectedPlayerGender(), player: detail.slug },
              replaceUrl: true,
            });
          }
        },
        error: () => {
          this.editorError.set('Impossible de charger la fiche du joueur.');
          this.loadingDetail.set(false);
        },
      });
    });
  }

  openEquipmentFromPlayer(slot: ProEquipmentSlot | null, player: ProPlayerDetail): void {
    if (!slot?.linked || !slot.catalogSlug) return;
    const base = slot.targetType === 'BLADE' ? '/blade' : '/rubber';
    this.router.navigate([base, slot.catalogSlug], {
      queryParams: {
        fromPlayer: player.slug,
        fromPlayerName: player.name,
        fromPlayerGender: player.gender ?? this.selectedPlayerGender(),
      },
    });
  }

  selectRubber(id: string): void {
    if (this.editingRubber()?.id === id) return;
    this.runWithDirtyGuard(() => {
      this.loadingDetail.set(true);
      this.editorError.set(null);
      this.api.getRubberDetail(id).subscribe({
        next: (detail) => {
          this.openRubberEditor(detail);
          this.loadingDetail.set(false);
        },
        error: () => {
          this.editorError.set('Erreur lors du chargement du revêtement.');
          this.loadingDetail.set(false);
        },
      });
    });
  }

  createNew(): void {
    if (!this.canEdit()) return;
    this.runWithDirtyGuard(() => {
      this.editorError.set(null);
      if (this.activeTab() === 'BLADE') {
        this.openBladeEditor({
          id: null,
          slug: '',
          brand: '',
          name: '',
          gripCategory: 'Shakehand',
          playStyleCategory: 'OFF',
          composition: { construction: 'ALL_WOOD', plyCount: null, plies: [], pliesSummary: null },
          ratings: { speed: null, spin: null, control: null, stiffness: null },
          weightGrams: null,
          thicknessMm: null,
          availableHandles: ['Flared'],
          imagePath: '',
          metadata: {},
          reviews: [],
        });
      } else {
        this.openRubberEditor({
          id: null,
          slug: '',
          brand: '',
          name: '',
          type: 'BACKSIDE',
          playStyleCategory: 'OFF',
          hardness: '',
          ratings: { speed: null, spin: null, control: null, stiffness: null },
          availableThicknesses: ['2.0', 'Max'],
          tacky: false,
          imagePath: '',
          metadata: {},
          reviews: [],
        });
      }
    });
  }

  requestCloseEditor(): void {
    this.runWithDirtyGuard(() => this.clearEditorState());
  }

  private openBladeEditor(detail: BladeDetail): void {
    this.editingRubber.set(null);
    this.selectedPlayer.set(null);
    const cloned: BladeDetail = {
      ...detail,
      composition: {
        ...detail.composition,
        plies: [...(detail.composition?.plies ?? [])],
      },
      ratings: { ...(detail.ratings ?? { speed: null, spin: null, control: null, stiffness: null }) },
      availableHandles: [...(detail.availableHandles ?? [])],
      metadata: { ...(detail.metadata ?? {}) },
      reviews: [...(detail.reviews ?? [])],
    };
    this.editingBlade.set(cloned);
    this.hydrateMetadataAndReviews(cloned.brand, cloned.metadata, cloned.reviews);
    this.initialSnapshot.set(this.computeCurrentSnapshot());
  }

  private openRubberEditor(detail: RubberDetail): void {
    this.editingBlade.set(null);
    this.selectedPlayer.set(null);
    const cloned: RubberDetail = {
      ...detail,
      ratings: { ...(detail.ratings ?? { speed: null, spin: null, control: null, stiffness: null }) },
      availableThicknesses: [...(detail.availableThicknesses ?? [])],
      metadata: { ...(detail.metadata ?? {}) },
      reviews: [...(detail.reviews ?? [])],
    };
    this.editingRubber.set(cloned);
    this.hydrateMetadataAndReviews(cloned.brand, cloned.metadata, cloned.reviews);
    this.initialSnapshot.set(this.computeCurrentSnapshot());
  }

  private hydrateMetadataAndReviews(
    brand: string,
    metadata: Record<string, string>,
    reviews: ReviewDto[]
  ): void {
    this.metadataRows.set(
      Object.entries(metadata || {}).map(([key, value]) => ({ key, value }))
    );
    const manuf = reviews.find((r) => r.authorType === 'MANUFACTURER');
    this.manufacturerReview.set(
      manuf
        ? { ...manuf }
        : {
            id: null,
            authorType: 'MANUFACTURER',
            authorDisplayName: brand ? `${brand} (Constructeur)` : 'Constructeur',
            authorCredentials: 'Fiche constructeur',
            recommendedPlayStyle: null,
            content: '',
          }
    );
    this.expertReviews.set(
      reviews.filter((r) => r.authorType !== 'MANUFACTURER').map((r) => ({ ...r }))
    );
    this.newMetaKey = '';
    this.newMetaValue = '';
    this.newPlyValue = '';
    this.newHandleOrThickness = '';
  }

  private clearEditorState(): void {
    const wasPlayer = this.selectedPlayer() !== null;
    this.editingBlade.set(null);
    this.editingRubber.set(null);
    this.selectedPlayer.set(null);
    this.metadataRows.set([]);
    this.manufacturerReview.set(null);
    this.expertReviews.set([]);
    this.initialSnapshot.set('');
    this.editorError.set(null);
    if (wasPlayer && this.activeTab() === 'PLAYER') {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { tab: 'players', gender: this.selectedPlayerGender() },
        replaceUrl: true,
      });
    }
  }

  // ---------- Form Mutations (trigger Signal change detection for isDirty) ----------

  touchBlade(): void {
    const b = this.editingBlade();
    if (b) this.editingBlade.set({ ...b });
  }

  touchRubber(): void {
    const r = this.editingRubber();
    if (r) this.editingRubber.set({ ...r });
  }

  touchMetadata(): void {
    this.metadataRows.set([...this.metadataRows()]);
  }

  touchManufacturerReview(): void {
    const m = this.manufacturerReview();
    if (m) this.manufacturerReview.set({ ...m });
  }

  touchExpertReviews(): void {
    this.expertReviews.set([...this.expertReviews()]);
  }

  addPly(): void {
    const val = this.newPlyValue.trim();
    const b = this.editingBlade();
    if (!val || !b) return;
    b.composition.plies = [...b.composition.plies, val];
    b.composition.plyCount = b.composition.plies.length;
    this.newPlyValue = '';
    this.touchBlade();
  }

  removePly(index: number): void {
    const b = this.editingBlade();
    if (!b) return;
    b.composition.plies = b.composition.plies.filter((_, i) => i !== index);
    b.composition.plyCount = b.composition.plies.length > 0 ? b.composition.plies.length : null;
    this.touchBlade();
  }

  addHandleOrThickness(): void {
    const val = this.newHandleOrThickness.trim();
    if (!val) return;
    const b = this.editingBlade();
    if (b) {
      if (!b.availableHandles.includes(val)) {
        b.availableHandles = [...b.availableHandles, val];
        this.touchBlade();
      }
    } else {
      const r = this.editingRubber();
      if (r && !r.availableThicknesses.includes(val)) {
        r.availableThicknesses = [...r.availableThicknesses, val];
        this.touchRubber();
      }
    }
    this.newHandleOrThickness = '';
  }

  removeHandle(index: number): void {
    const b = this.editingBlade();
    if (!b) return;
    b.availableHandles = b.availableHandles.filter((_, i) => i !== index);
    this.touchBlade();
  }

  removeThickness(index: number): void {
    const r = this.editingRubber();
    if (!r) return;
    r.availableThicknesses = r.availableThicknesses.filter((_, i) => i !== index);
    this.touchRubber();
  }

  addMetadataRow(): void {
    const k = this.newMetaKey.trim();
    const v = this.newMetaValue.trim();
    if (!k || !v) return;
    this.metadataRows.set([...this.metadataRows(), { key: k, value: v }]);
    this.newMetaKey = '';
    this.newMetaValue = '';
  }

  removeMetadataRow(index: number): void {
    this.metadataRows.set(this.metadataRows().filter((_, i) => i !== index));
  }

  addExpertReview(): void {
    if (!this.canEdit()) return;
    const currentUser = this.auth.user();
    const next: ReviewDto = {
      id: null,
      authorType: 'REVIEWER',
      authorDisplayName: currentUser?.displayName ?? '',
      authorCredentials: currentUser?.credentials ?? '',
      recommendedPlayStyle: null,
      content: '',
    };
    this.expertReviews.set([next, ...this.expertReviews()]);
  }

  removeExpertReview(index: number): void {
    this.expertReviews.set(this.expertReviews().filter((_, i) => i !== index));
  }

  appendPromptToManufacturer(chip: string): void {
    const m = this.manufacturerReview();
    if (!m) return;
    m.content = m.content ? `${m.content.trimEnd()}\n${chip}` : chip;
    this.touchManufacturerReview();
  }

  appendPromptToExpert(index: number, chip: string): void {
    const list = this.expertReviews();
    const rev = list[index];
    if (!rev) return;
    rev.content = rev.content ? `${rev.content.trimEnd()}\n${chip}` : chip;
    this.touchExpertReviews();
  }

  // ---------- Unified Save ----------

  saveCurrent(onSuccess?: () => void): void {
    this.editorError.set(null);
    const metadataMap = this.buildMetadataRecord();
    const reviewsPayload = this.buildReviewsPayload();

    const blade = this.editingBlade();
    if (blade) {
      if (!blade.brand.trim() || !blade.name.trim()) {
        this.editorError.set('La marque et le nom sont obligatoires.');
        return;
      }
      const payload: BladeDetail = {
        ...blade,
        composition: {
          ...blade.composition,
          plyCount:
            blade.composition.plies.length > 0
              ? blade.composition.plies.length
              : blade.composition.plyCount,
        },
        metadata: metadataMap,
        reviews: reviewsPayload,
      };
      this.saving.set(true);
      this.api.saveBlade(payload).subscribe({
        next: (saved) => {
          this.saving.set(false);
          this.openBladeEditor(saved);
          this.showToast('Bois enregistré avec succès');
          this.loadBrands();
          this.loadList();
          onSuccess?.();
        },
        error: (err) => {
          this.saving.set(false);
          this.editorError.set(err?.error?.message || 'Erreur lors de l’enregistrement du bois.');
        },
      });
      return;
    }

    const rubber = this.editingRubber();
    if (rubber) {
      if (!rubber.brand.trim() || !rubber.name.trim()) {
        this.editorError.set('La marque et le nom sont obligatoires.');
        return;
      }
      const payload: RubberDetail = {
        ...rubber,
        metadata: metadataMap,
        reviews: reviewsPayload,
      };
      this.saving.set(true);
      this.api.saveRubber(payload).subscribe({
        next: (saved) => {
          this.saving.set(false);
          this.openRubberEditor(saved);
          this.showToast('Revêtement enregistré avec succès');
          this.loadBrands();
          this.loadList();
          onSuccess?.();
        },
        error: (err) => {
          this.saving.set(false);
          this.editorError.set(err?.error?.message || 'Erreur lors de l’enregistrement du revêtement.');
        },
      });
    }
  }

  // ---------- Dirty Guard & Modal Handlers ----------

  private runWithDirtyGuard(action: () => void): void {
    if (!this.isDirty()) {
      action();
      return;
    }
    this.pendingAction = action;
    this.confirmOpen.set(true);
  }

  onConfirmSaveAndClose(): void {
    const next = this.pendingAction;
    this.saveCurrent(() => {
      this.confirmOpen.set(false);
      this.pendingAction = null;
      next?.();
    });
  }

  onConfirmDiscardAndClose(): void {
    const next = this.pendingAction;
    this.confirmOpen.set(false);
    this.pendingAction = null;
    next?.();
  }

  onConfirmCancel(): void {
    this.confirmOpen.set(false);
    this.pendingAction = null;
  }

  private buildMetadataRecord(): Record<string, string> {
    const record: Record<string, string> = {};
    for (const row of this.metadataRows()) {
      const k = row.key.trim();
      const v = row.value.trim();
      if (k && v) {
        record[k] = v;
      }
    }
    return record;
  }

  private buildReviewsPayload(): ReviewDto[] {
    const list: ReviewDto[] = [];
    const manuf = this.manufacturerReview();
    if (manuf && manuf.content.trim()) {
      const brandName = this.editingBlade()?.brand ?? this.editingRubber()?.brand ?? '';
      list.push({
        ...manuf,
        authorType: 'MANUFACTURER',
        authorDisplayName: manuf.authorDisplayName.trim() || (brandName ? `${brandName} (Constructeur)` : 'Constructeur'),
        authorCredentials: manuf.authorCredentials?.trim() || 'Fiche constructeur',
        content: manuf.content.trim(),
      });
    }
    for (const rev of this.expertReviews()) {
      if (rev.content.trim()) {
        list.push({
          ...rev,
          authorDisplayName: rev.authorDisplayName.trim() || 'Expert',
          content: rev.content.trim(),
        });
      }
    }
    return list;
  }

  private computeCurrentSnapshot(): string {
    return JSON.stringify({
      blade: this.editingBlade(),
      rubber: this.editingRubber(),
      meta: this.metadataRows(),
      manuf: this.manufacturerReview(),
      experts: this.expertReviews(),
    });
  }

  findSimilar(
    targetType: EquipmentTargetType,
    id: string | null,
    name: string,
    modifier: SimilarityModifier = 'SIMILAR'
  ): void {
    if (!id) return;
    this.router.navigate(['/discover'], {
      queryParams: {
        similarTo: id,
        targetType,
        name,
        modifier,
      },
    });
  }

  async shareCurrent(): Promise<void> {
    const b = this.editingBlade();
    if (b?.slug) {
      const outcome = await this.shareService.shareEquipment({
        targetType: 'BLADE',
        slug: b.slug,
        brand: b.brand,
        name: b.name,
      });
      if (outcome === 'copied') this.showToast('🔗 Lien de la fiche copié !');
      return;
    }
    const r = this.editingRubber();
    if (r?.slug) {
      const outcome = await this.shareService.shareEquipment({
        targetType: 'RUBBER',
        slug: r.slug,
        brand: r.brand,
        name: r.name,
      });
      if (outcome === 'copied') this.showToast('🔗 Lien de la fiche copié !');
    }
  }

  openSimilarForCurrent(modifier: SimilarityModifier = 'SIMILAR'): void {
    const b = this.editingBlade();
    if (b?.id) {
      this.findSimilar('BLADE', b.id, b.name, modifier);
      return;
    }
    const r = this.editingRubber();
    if (r?.id) {
      this.findSimilar('RUBBER', r.id, r.name, modifier);
    }
  }

  isMatched(targetType: EquipmentTargetType, id: string | null | undefined): boolean {
    return this.favorites.isMatched(targetType, id);
  }

  isCurrentMatched(): boolean {
    const b = this.editingBlade();
    if (b?.id) return this.favorites.isMatched('BLADE', b.id);
    const r = this.editingRubber();
    if (r?.id) return this.favorites.isMatched('RUBBER', r.id);
    return false;
  }

  toggleMatchForBladeSummary(item: BladeSummary): void {
    const highlights = ['Catalogue'];
    if (item.playStyleCategory) highlights.push(formatCategory(item.playStyleCategory));
    if (item.construction) highlights.push(formatConstruction(item.construction));
    if (item.weightGrams) highlights.push(`${item.weightGrams}g`);
    this.toggleMatch('BLADE', item.id, highlights);
  }

  toggleMatchForRubberSummary(item: RubberSummary): void {
    const highlights = ['Catalogue', formatRubberType(item.type)];
    if (item.playStyleCategory) highlights.push(formatCategory(item.playStyleCategory));
    if (item.hardness) highlights.push(`Dureté ${item.hardness}`);
    this.toggleMatch('RUBBER', item.id, highlights);
  }

  toggleMatchForCurrent(): void {
    const b = this.editingBlade();
    if (b?.id) {
      const highlights = ['Catalogue'];
      if (b.playStyleCategory) highlights.push(formatCategory(b.playStyleCategory));
      if (b.composition?.construction) highlights.push(formatConstruction(b.composition.construction));
      if (b.weightGrams) highlights.push(`${b.weightGrams}g`);
      this.toggleMatch('BLADE', b.id, highlights);
      return;
    }
    const r = this.editingRubber();
    if (r?.id) {
      const highlights = ['Catalogue', formatRubberType(r.type)];
      if (r.playStyleCategory) highlights.push(formatCategory(r.playStyleCategory));
      if (r.hardness) highlights.push(`Dureté ${r.hardness}`);
      this.toggleMatch('RUBBER', r.id, highlights);
    }
  }

  private toggleMatch(targetType: EquipmentTargetType, id: string, highlights: string[]): void {
    if (!this.auth.isLoggedIn()) {
      this.showToast('🔒 Connectez-vous (onglet Compte) pour enregistrer ce match');
      return;
    }
    const existing = this.favorites.findMatchEntry(targetType, id);
    if (existing) {
      this.favorites.removeMatch(existing.id);
      this.showToast('Match retiré de vos favoris');
      return;
    }
    this.favorites.addFromCatalog({
      targetType,
      targetId: id,
      searchQuery: 'Ajouté depuis le catalogue',
      highlights,
      onSuccess: () => this.showToast('♥ Ajouté à vos Matchs'),
      onError: () => this.showToast('Impossible d’enregistrer ce match'),
    });
  }

  splitBullets(content: string): string[] {
    return (content || '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter((l) => l.length > 0);
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set(null);
      }
    }, 3000);
  }
}
