import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  BladeConstruction,
  CATEGORY_OPTIONS,
  CONSTRUCTION_OPTIONS,
  EquipmentCategory,
  EquipmentTargetType,
  PageResult,
  ProGrip,
  ProPlayingStyle,
  RUBBER_TYPE_OPTIONS,
  RubberType,
  formatCategory,
  formatConstruction,
  formatEstimatedSales,
  formatRecentPopularity,
  formatRubberType,
} from '../../core/models/equipment.models';
import {
  ChartHint,
  DominantHand,
  ProStatDimension,
  ProStatsFacets,
  ProStatsFilterParams,
  ProStatsPlayerItem,
  ProStatsSummary,
  StatBucket,
  StatDimension,
  StatEquipmentItem,
  StatMetric,
  StatsFacets,
  StatsFilterParams,
  StatsScope,
  StatsSortBy,
  StatsSummary,
  formatCompactNumber,
} from '../../core/models/stats.models';
import { EquipmentApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { DonutChartComponent } from '../../shared/components/donut-chart.component';
import { HorizontalBarChartComponent } from '../../shared/components/horizontal-bar-chart.component';

interface DimensionPreset<T extends string> {
  dimension: T;
  label: string;
  icon: string;
}

interface RangePreset<T> {
  id: string;
  label: string;
  min: T | null;
  max: T | null;
}

interface ActiveChip {
  id: string;
  label: string;
  remove: () => void;
}

@Component({
  selector: 'app-stats',
  standalone: true,
  imports: [FormsModule, HorizontalBarChartComponent, DonutChartComponent],
  templateUrl: './stats.component.html',
  styleUrl: './stats.component.scss',
})
export class StatsComponent implements OnInit {
  private readonly api = inject(EquipmentApiService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly favorites = inject(FavoritesService);

  readonly categoryOptions = CATEGORY_OPTIONS;
  readonly constructionOptions = CONSTRUCTION_OPTIONS;
  readonly rubberTypeOptions = RUBBER_TYPE_OPTIONS;

  readonly proPresets: DimensionPreset<ProStatDimension>[] = [
    { dimension: 'ALL_BRANDS', label: 'Marques jouées', icon: '🏷' },
    { dimension: 'BLADE_BRAND', label: 'Marque bois', icon: '🏓' },
    { dimension: 'BLADE_MODEL', label: 'Modèle bois', icon: '🪵' },
    { dimension: 'FH_RUBBER_BRAND', label: 'Marque CD', icon: '🔴' },
    { dimension: 'FH_RUBBER_MODEL', label: 'Modèle CD', icon: '🔥' },
    { dimension: 'BH_RUBBER_BRAND', label: 'Marque RV', icon: '🔵' },
    { dimension: 'BH_RUBBER_MODEL', label: 'Modèle RV', icon: '💨' },
    { dimension: 'PLAY_STYLE_TAG', label: 'Tags de jeu', icon: '🎯' },
    { dimension: 'COUNTRY', label: 'Pays', icon: '🌍' },
    { dimension: 'GRIP', label: 'Prise', icon: '✋' },
    { dimension: 'PLAYING_STYLE', label: 'Style', icon: '⚡' },
    { dimension: 'GENDER', label: 'Genre', icon: '👥' },
  ];

  readonly bladePresets: DimensionPreset<StatDimension>[] = [
    { dimension: 'BRAND', label: 'Marques', icon: '🏷' },
    { dimension: 'CONSTRUCTION', label: 'Constructions', icon: '🧱' },
    { dimension: 'CATEGORY', label: 'Catégories', icon: '⚡' },
    { dimension: 'WEIGHT_BUCKET', label: 'Poids', icon: '⚖️' },
    { dimension: 'OUTER_PLY', label: 'Plis ext.', icon: '🪵' },
    { dimension: 'PLY_COUNT', label: 'Nb plis', icon: '📚' },
    { dimension: 'GRIP_CATEGORY', label: 'Prises', icon: '✋' },
    { dimension: 'POPULARITY_TIER', label: 'Tendance 12m', icon: '📈' },
    { dimension: 'HAS_EXPERT_REVIEW', label: 'Avis experts', icon: '💬' },
  ];

  readonly rubberPresets: DimensionPreset<StatDimension>[] = [
    { dimension: 'BRAND', label: 'Marques', icon: '🏷' },
    { dimension: 'RUBBER_TYPE', label: 'Types', icon: '🔴' },
    { dimension: 'CATEGORY', label: 'Catégories', icon: '⚡' },
    { dimension: 'HARDNESS_BUCKET', label: 'Dureté', icon: '💎' },
    { dimension: 'TACKY', label: 'Collant', icon: '🧲' },
    { dimension: 'POPULARITY_TIER', label: 'Tendance 12m', icon: '📈' },
    { dimension: 'HAS_EXPERT_REVIEW', label: 'Avis experts', icon: '💬' },
  ];

  readonly rankingRanges: { label: string; max: number | null }[] = [
    { label: 'Tous', max: null },
    { label: 'Top 20', max: 20 },
    { label: 'Top 50', max: 50 },
    { label: 'Top 100', max: 100 },
  ];

  readonly weightRanges: RangePreset<number>[] = [
    { id: 'all', label: 'Tous', min: null, max: null },
    { id: 'ultralight', label: '< 80 g', min: null, max: 79 },
    { id: 'light', label: '80 – 84 g', min: 80, max: 84 },
    { id: 'std', label: '85 – 89 g', min: 85, max: 89 },
    { id: 'heavy', label: '90 g+', min: 90, max: null },
  ];

  readonly hardnessRanges: RangePreset<number>[] = [
    { id: 'all', label: 'Toutes', min: null, max: null },
    { id: 'soft', label: '< 40° Tendre', min: null, max: 39.5 },
    { id: 'medsoft', label: '40 – 43,5°', min: 40, max: 43.5 },
    { id: 'med', label: '44 – 47,5°', min: 44, max: 47.5 },
    { id: 'hard', label: '48°+ Dur', min: 48, max: null },
  ];

  readonly popularityFloors: { label: string; value: number | null }[] = [
    { label: 'Toutes', value: null },
    { label: '≥ 7,0/10', value: 7.0 },
    { label: '≥ 8,0/10', value: 8.0 },
    { label: '≥ 8,5/10', value: 8.5 },
  ];

  // Primary state (PRO = Joueurs pros avec tags, BLADE = Catalogue bois, RUBBER = Catalogue revêtements)
  readonly scope = signal<StatsScope>('PRO');
  readonly proGroupBy = signal<ProStatDimension>('ALL_BRANDS');
  readonly groupBy = signal<StatDimension>('BRAND');
  readonly metric = signal<StatMetric>('COUNT');
  readonly chartOverride = signal<ChartHint | null>(null);

  // Pro player filters
  readonly proTagInput = signal('');
  readonly appliedProTagQuery = signal<string | null>(null);
  readonly selectedProTags = signal<string[]>([]);
  readonly selectedProGender = signal<string | null>(null);
  readonly selectedProCountries = signal<string[]>([]);
  readonly selectedProStyle = signal<ProPlayingStyle | null>(null);
  readonly selectedProGrip = signal<ProGrip | null>(null);
  readonly selectedProHand = signal<DominantHand | null>(null);
  readonly selectedMaxRank = signal<number | null>(null);
  readonly selectedProBrands = signal<string[]>([]);
  readonly selectedProBladeModels = signal<string[]>([]);
  readonly selectedProFhModels = signal<string[]>([]);
  readonly selectedProBhModels = signal<string[]>([]);
  readonly proCountrySearch = signal('');
  readonly proBladeModelSearch = signal('');
  readonly proFhModelSearch = signal('');
  readonly proBhModelSearch = signal('');

  // Equipment filters
  readonly selectedBrands = signal<string[]>([]);
  readonly selectedCategories = signal<EquipmentCategory[]>([]);
  readonly selectedConstructions = signal<BladeConstruction[]>([]);
  readonly selectedRubberTypes = signal<RubberType[]>([]);
  readonly selectedOuterPly = signal<string | null>(null);
  readonly selectedWeightRangeId = signal<string>('all');
  readonly selectedHardnessRangeId = signal<string>('all');
  readonly selectedTacky = signal<boolean | null>(null);
  readonly minRecentPopularity = signal<number | null>(null);
  readonly onlyWithExpertReviews = signal<boolean>(false);

  // Drawer UI state
  readonly filterDrawerOpen = signal(false);
  readonly brandSearch = signal('');

  // Server data
  readonly proFacets = signal<ProStatsFacets | null>(null);
  readonly proSummary = signal<ProStatsSummary | null>(null);
  readonly proDrillResult = signal<PageResult<ProStatsPlayerItem> | null>(null);
  readonly facets = signal<StatsFacets | null>(null);
  readonly summary = signal<StatsSummary | null>(null);
  readonly drillResult = signal<PageResult<StatEquipmentItem> | null>(null);
  readonly loadingSummary = signal(false);
  readonly loadingDrill = signal(false);
  readonly error = signal<string | null>(null);

  // Drill-down state
  readonly selectedBucket = signal<StatBucket | null>(null);
  readonly drillSortBy = signal<StatsSortBy>('RECENT_POPULARITY');
  readonly drillPage = signal(0);
  readonly toast = signal<string | null>(null);

  readonly formatCategory = formatCategory;
  readonly formatEstimatedSales = formatEstimatedSales;
  readonly formatRecentPopularity = formatRecentPopularity;
  readonly formatCompactNumber = formatCompactNumber;

  readonly isProScope = computed(() => this.scope() === 'PRO');
  readonly equipmentTargetType = computed<EquipmentTargetType>(() =>
    this.scope() === 'RUBBER' ? 'RUBBER' : 'BLADE'
  );

  readonly visibleEquipPresets = computed(() =>
    this.scope() === 'RUBBER' ? this.rubberPresets : this.bladePresets
  );

  readonly activeBuckets = computed<StatBucket[]>(() =>
    this.isProScope() ? (this.proSummary()?.buckets ?? []) : (this.summary()?.buckets ?? [])
  );

  readonly activeTotalMatching = computed<number>(() =>
    this.isProScope() ? (this.proSummary()?.totalMatching ?? 0) : (this.summary()?.totalMatching ?? 0)
  );

  readonly effectiveChart = computed<ChartHint>(() => {
    if (!this.isProScope() && this.metric() === 'AVG_RECENT_POPULARITY') return 'HORIZONTAL_BAR';
    const override = this.chartOverride();
    if (override) return override;
    if (this.isProScope()) return this.proSummary()?.recommendedChart ?? 'HORIZONTAL_BAR';
    return this.summary()?.recommendedChart ?? 'HORIZONTAL_BAR';
  });

  readonly canUseDonut = computed(() => {
    if (this.isProScope()) {
      const dim = this.proGroupBy();
      if (dim === 'PLAY_STYLE_TAG' || dim === 'ALL_BRANDS') return false;
    } else if (this.metric() === 'AVG_RECENT_POPULARITY') {
      return false;
    }
    const count = this.activeBuckets().length;
    return count > 0 && count <= 8;
  });

  // Smart suggestions for player tags while typing (e.g. "rotation coup droit")
  readonly matchingProTagSuggestions = computed(() => {
    const allTags = this.proFacets()?.tags ?? [];
    const selected = this.selectedProTags();
    const raw = this.proTagInput().trim().toLowerCase();
    const norm = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

    if (!raw) {
      return allTags.filter((t) => !selected.includes(t)).slice(0, 8);
    }

    const tokens = norm(raw)
      .split(/\s+/)
      .filter((w) => w.length >= 2);
    return allTags
      .filter((t) => !selected.includes(t))
      .filter((tag) => {
        const nt = norm(tag);
        const expanded =
          nt +
          (nt.includes(' cd') || nt.endsWith('cd') ? ' coup droit forehand' : '') +
          (nt.includes('revers') ? ' rv backhand' : '') +
          (nt.includes('topspin') ? ' rotation effet spin' : '');
        return tokens.some((tok) => expanded.includes(tok));
      })
      .slice(0, 8);
  });

  readonly filteredProCountries = computed(() => {
    const all = this.proFacets()?.countries ?? [];
    const q = this.proCountrySearch().trim().toLowerCase();
    if (!q) return all.slice(0, 16);
    return all.filter((c) => c.toLowerCase().includes(q)).slice(0, 20);
  });

  readonly filteredProBladeModels = computed(() => {
    const all = this.proFacets()?.bladeModels ?? [];
    const q = this.proBladeModelSearch().trim().toLowerCase();
    if (!q) return all.slice(0, 12);
    return all.filter((m) => m.toLowerCase().includes(q)).slice(0, 18);
  });

  readonly filteredProFhModels = computed(() => {
    const all = this.proFacets()?.fhRubberModels ?? [];
    const q = this.proFhModelSearch().trim().toLowerCase();
    if (!q) return all.slice(0, 12);
    return all.filter((m) => m.toLowerCase().includes(q)).slice(0, 18);
  });

  readonly filteredProBhModels = computed(() => {
    const all = this.proFacets()?.bhRubberModels ?? [];
    const q = this.proBhModelSearch().trim().toLowerCase();
    if (!q) return all.slice(0, 12);
    return all.filter((m) => m.toLowerCase().includes(q)).slice(0, 18);
  });

  readonly filteredBrandOptions = computed(() => {
    const all = this.facets()?.brands ?? [];
    const q = this.brandSearch().trim().toLowerCase();
    if (!q) return all.slice(0, 18);
    return all.filter((b) => b.toLowerCase().includes(q)).slice(0, 24);
  });

  readonly activeChips = computed<ActiveChip[]>(() => {
    const chips: ActiveChip[] = [];

    if (this.isProScope()) {
      const tq = this.appliedProTagQuery();
      if (tq) {
        chips.push({
          id: `proTagQuery:${tq}`,
          label: `🔍 « ${tq} »`,
          remove: () => {
            this.appliedProTagQuery.set(null);
            this.proTagInput.set('');
            this.reloadSummary();
          },
        });
      }
      for (const tag of this.selectedProTags()) {
        chips.push({
          id: `proTag:${tag}`,
          label: `🎯 ${tag}`,
          remove: () => {
            this.selectedProTags.update((list) => list.filter((x) => x !== tag));
            this.reloadSummary();
          },
        });
      }
      if (this.selectedMaxRank() !== null) {
        chips.push({
          id: `rank:${this.selectedMaxRank()}`,
          label: `Top ${this.selectedMaxRank()} WTT`,
          remove: () => {
            this.selectedMaxRank.set(null);
            this.reloadSummary();
          },
        });
      }
      if (this.selectedProGender()) {
        chips.push({
          id: `gender:${this.selectedProGender()}`,
          label: this.selectedProGender() === 'FEMALE' ? 'Femmes' : 'Hommes',
          remove: () => {
            this.selectedProGender.set(null);
            this.reloadSummary();
          },
        });
      }
      if (this.selectedProStyle()) {
        chips.push({
          id: `style:${this.selectedProStyle()}`,
          label: this.selectedProStyle() === 'DEFENSE' ? 'Défenseur' : 'Attaquant',
          remove: () => {
            this.selectedProStyle.set(null);
            this.reloadSummary();
          },
        });
      }
      if (this.selectedProGrip()) {
        chips.push({
          id: `grip:${this.selectedProGrip()}`,
          label: this.selectedProGrip() === 'PENHOLD' ? 'Porte-plume' : 'Shakehand',
          remove: () => {
            this.selectedProGrip.set(null);
            this.reloadSummary();
          },
        });
      }
      if (this.selectedProHand()) {
        chips.push({
          id: `hand:${this.selectedProHand()}`,
          label: this.selectedProHand() === 'LEFT' ? 'Gaucher' : 'Droitier',
          remove: () => {
            this.selectedProHand.set(null);
            this.reloadSummary();
          },
        });
      }
      for (const c of this.selectedProCountries()) {
        chips.push({
          id: `country:${c}`,
          label: c,
          remove: () => {
            this.selectedProCountries.update((list) => list.filter((x) => x !== c));
            this.reloadSummary();
          },
        });
      }
      for (const b of this.selectedProBrands()) {
        chips.push({
          id: `proBrand:${b}`,
          label: b,
          remove: () => {
            this.selectedProBrands.update((list) => list.filter((x) => x !== b));
            this.reloadSummary();
          },
        });
      }
      for (const m of this.selectedProBladeModels()) {
        chips.push({
          id: `proBlade:${m}`,
          label: `🏓 ${m}`,
          remove: () => {
            this.selectedProBladeModels.update((list) => list.filter((x) => x !== m));
            this.reloadSummary();
          },
        });
      }
      for (const m of this.selectedProFhModels()) {
        chips.push({
          id: `proFh:${m}`,
          label: `🔴 CD : ${m}`,
          remove: () => {
            this.selectedProFhModels.update((list) => list.filter((x) => x !== m));
            this.reloadSummary();
          },
        });
      }
      for (const m of this.selectedProBhModels()) {
        chips.push({
          id: `proBh:${m}`,
          label: `🔵 RV : ${m}`,
          remove: () => {
            this.selectedProBhModels.update((list) => list.filter((x) => x !== m));
            this.reloadSummary();
          },
        });
      }
      return chips;
    }

    // Equipment chips (BLADE / RUBBER)
    for (const b of this.selectedBrands()) {
      chips.push({
        id: `brand:${b}`,
        label: b,
        remove: () => {
          this.selectedBrands.update((list) => list.filter((x) => x !== b));
          this.reloadSummary();
        },
      });
    }
    for (const c of this.selectedCategories()) {
      chips.push({
        id: `cat:${c}`,
        label: formatCategory(c),
        remove: () => {
          this.selectedCategories.update((list) => list.filter((x) => x !== c));
          this.reloadSummary();
        },
      });
    }
    if (this.scope() === 'BLADE') {
      for (const co of this.selectedConstructions()) {
        chips.push({
          id: `const:${co}`,
          label: formatConstruction(co),
          remove: () => {
            this.selectedConstructions.update((list) => list.filter((x) => x !== co));
            this.reloadSummary();
          },
        });
      }
      const wId = this.selectedWeightRangeId();
      if (wId !== 'all') {
        const range = this.weightRanges.find((r) => r.id === wId);
        if (range) {
          chips.push({
            id: `weight:${wId}`,
            label: `Poids ${range.label}`,
            remove: () => {
              this.selectedWeightRangeId.set('all');
              this.reloadSummary();
            },
          });
        }
      }
      const ply = this.selectedOuterPly();
      if (ply) {
        chips.push({
          id: `ply:${ply}`,
          label: `Pli ext. ${ply}`,
          remove: () => {
            this.selectedOuterPly.set(null);
            this.reloadSummary();
          },
        });
      }
    } else {
      for (const rt of this.selectedRubberTypes()) {
        chips.push({
          id: `rt:${rt}`,
          label: formatRubberType(rt),
          remove: () => {
            this.selectedRubberTypes.update((list) => list.filter((x) => x !== rt));
            this.reloadSummary();
          },
        });
      }
      const hId = this.selectedHardnessRangeId();
      if (hId !== 'all') {
        const range = this.hardnessRanges.find((r) => r.id === hId);
        if (range) {
          chips.push({
            id: `hard:${hId}`,
            label: `Dureté ${range.label}`,
            remove: () => {
              this.selectedHardnessRangeId.set('all');
              this.reloadSummary();
            },
          });
        }
      }
      const tacky = this.selectedTacky();
      if (tacky !== null) {
        chips.push({
          id: `tacky:${tacky}`,
          label: tacky ? 'Collant (Tacky)' : 'Non collant',
          remove: () => {
            this.selectedTacky.set(null);
            this.reloadSummary();
          },
        });
      }
    }
    const minPop = this.minRecentPopularity();
    if (minPop !== null) {
      chips.push({
        id: `pop:${minPop}`,
        label: `12m ≥ ${minPop.toFixed(1).replace('.', ',')}/10`,
        remove: () => {
          this.minRecentPopularity.set(null);
          this.reloadSummary();
        },
      });
    }
    if (this.onlyWithExpertReviews()) {
      chips.push({
        id: 'expert:true',
        label: 'Avis expert',
        remove: () => {
          this.onlyWithExpertReviews.set(false);
          this.reloadSummary();
        },
      });
    }
    return chips;
  });

  readonly activeFilterCount = computed(() => this.activeChips().length);

  ngOnInit(): void {
    this.loadFacetsAndSummary();
  }

  setScope(next: StatsScope): void {
    if (this.scope() === next) return;
    this.scope.set(next);
    this.chartOverride.set(null);
    this.clearDrilldown();
    if (next === 'PRO') {
      this.proGroupBy.set('ALL_BRANDS');
    } else {
      this.groupBy.set('BRAND');
    }
    this.loadFacetsAndSummary();
  }

  selectProPreset(dimension: ProStatDimension): void {
    if (this.proGroupBy() === dimension) return;
    this.proGroupBy.set(dimension);
    this.chartOverride.set(null);
    this.clearDrilldown();
    this.reloadSummary();
  }

  selectEquipPreset(dimension: StatDimension): void {
    if (this.groupBy() === dimension) return;
    this.groupBy.set(dimension);
    this.chartOverride.set(null);
    this.clearDrilldown();
    this.reloadSummary();
  }

  setMetric(m: StatMetric): void {
    if (this.metric() === m) return;
    this.metric.set(m);
    if (m === 'AVG_RECENT_POPULARITY') {
      this.chartOverride.set('HORIZONTAL_BAR');
    }
    this.clearDrilldown();
    this.reloadSummary();
  }

  setChartType(hint: ChartHint): void {
    if (hint === 'DONUT' && !this.canUseDonut()) return;
    this.chartOverride.set(hint);
  }

  // ---------- Pro tag search & filter toggles ----------

  applyProTagQuery(): void {
    const trimmed = this.proTagInput().trim();
    this.appliedProTagQuery.set(trimmed ? trimmed : null);
    this.reloadSummary();
  }

  onProTagInputChange(val: string): void {
    this.proTagInput.set(val);
    if (!val.trim() && this.appliedProTagQuery()) {
      this.appliedProTagQuery.set(null);
      this.reloadSummary();
    }
  }

  pickProTagSuggestion(tag: string): void {
    if (!this.selectedProTags().includes(tag)) {
      this.selectedProTags.update((list) => [...list, tag]);
    }
    this.proTagInput.set('');
    this.appliedProTagQuery.set(null);
    this.reloadSummary();
  }

  toggleProTag(tag: string): void {
    this.selectedProTags.update((list) =>
      list.includes(tag) ? list.filter((t) => t !== tag) : [...list, tag]
    );
    this.reloadSummary();
  }

  toggleProCountry(country: string): void {
    this.selectedProCountries.update((list) =>
      list.includes(country) ? list.filter((c) => c !== country) : [...list, country]
    );
    this.reloadSummary();
  }

  toggleProBrand(brand: string): void {
    this.selectedProBrands.update((list) =>
      list.includes(brand) ? list.filter((b) => b !== brand) : [...list, brand]
    );
    this.reloadSummary();
  }

  toggleProBladeModel(model: string): void {
    this.selectedProBladeModels.update((list) =>
      list.includes(model) ? list.filter((m) => m !== model) : [...list, model]
    );
    this.reloadSummary();
  }

  toggleProFhModel(model: string): void {
    this.selectedProFhModels.update((list) =>
      list.includes(model) ? list.filter((m) => m !== model) : [...list, model]
    );
    this.reloadSummary();
  }

  toggleProBhModel(model: string): void {
    this.selectedProBhModels.update((list) =>
      list.includes(model) ? list.filter((m) => m !== model) : [...list, model]
    );
    this.reloadSummary();
  }

  setProGender(g: string | null): void {
    this.selectedProGender.set(g);
    this.reloadSummary();
  }

  setProStyle(s: ProPlayingStyle | null): void {
    this.selectedProStyle.set(s);
    this.reloadSummary();
  }

  setProGrip(g: ProGrip | null): void {
    this.selectedProGrip.set(g);
    this.reloadSummary();
  }

  setProHand(h: DominantHand | null): void {
    this.selectedProHand.set(h);
    this.reloadSummary();
  }

  setMaxRank(max: number | null): void {
    this.selectedMaxRank.set(max);
    this.reloadSummary();
  }

  // ---------- Equipment filter toggles ----------

  toggleBrand(brand: string): void {
    this.selectedBrands.update((list) =>
      list.includes(brand) ? list.filter((b) => b !== brand) : [...list, brand]
    );
    this.reloadSummary();
  }

  toggleCategory(cat: EquipmentCategory): void {
    this.selectedCategories.update((list) =>
      list.includes(cat) ? list.filter((c) => c !== cat) : [...list, cat]
    );
    this.reloadSummary();
  }

  toggleConstruction(co: BladeConstruction): void {
    this.selectedConstructions.update((list) =>
      list.includes(co) ? list.filter((c) => c !== co) : [...list, co]
    );
    this.reloadSummary();
  }

  toggleRubberType(rt: RubberType): void {
    this.selectedRubberTypes.update((list) =>
      list.includes(rt) ? list.filter((t) => t !== rt) : [...list, rt]
    );
    this.reloadSummary();
  }

  setWeightRange(id: string): void {
    this.selectedWeightRangeId.set(id);
    this.reloadSummary();
  }

  setHardnessRange(id: string): void {
    this.selectedHardnessRangeId.set(id);
    this.reloadSummary();
  }

  setOuterPly(ply: string | null): void {
    this.selectedOuterPly.set(this.selectedOuterPly() === ply ? null : ply);
    this.reloadSummary();
  }

  setTacky(val: boolean | null): void {
    this.selectedTacky.set(val);
    this.reloadSummary();
  }

  setMinPopularity(val: number | null): void {
    this.minRecentPopularity.set(val);
    this.reloadSummary();
  }

  toggleOnlyExpert(): void {
    this.onlyWithExpertReviews.update((v) => !v);
    this.reloadSummary();
  }

  resetAllFilters(): void {
    if (this.isProScope()) {
      this.proTagInput.set('');
      this.appliedProTagQuery.set(null);
      this.selectedProTags.set([]);
      this.selectedProGender.set(null);
      this.selectedProCountries.set([]);
      this.selectedProStyle.set(null);
      this.selectedProGrip.set(null);
      this.selectedProHand.set(null);
      this.selectedMaxRank.set(null);
      this.selectedProBrands.set([]);
      this.selectedProBladeModels.set([]);
      this.selectedProFhModels.set([]);
      this.selectedProBhModels.set([]);
      this.proCountrySearch.set('');
      this.proBladeModelSearch.set('');
      this.proFhModelSearch.set('');
      this.proBhModelSearch.set('');
    } else {
      this.selectedBrands.set([]);
      this.selectedCategories.set([]);
      this.selectedConstructions.set([]);
      this.selectedRubberTypes.set([]);
      this.selectedOuterPly.set(null);
      this.selectedWeightRangeId.set('all');
      this.selectedHardnessRangeId.set('all');
      this.selectedTacky.set(null);
      this.minRecentPopularity.set(null);
      this.onlyWithExpertReviews.set(false);
      this.brandSearch.set('');
    }
    this.clearDrilldown();
    this.reloadSummary();
  }

  // ---------- Chart interaction & Drill-down ----------

  onSelectBucket(bucket: StatBucket): void {
    if (this.selectedBucket()?.key === bucket.key) {
      this.clearDrilldown();
      return;
    }
    this.selectedBucket.set(bucket);
    this.drillPage.set(0);
    this.loadDrilldown();
  }

  clearDrilldown(): void {
    this.selectedBucket.set(null);
    this.drillResult.set(null);
    this.proDrillResult.set(null);
    this.drillPage.set(0);
  }

  setDrillSort(sort: StatsSortBy): void {
    if (this.drillSortBy() === sort) return;
    this.drillSortBy.set(sort);
    this.drillPage.set(0);
    this.loadDrilldown();
  }

  goToDrillPage(nextPage: number): void {
    const total = this.isProScope()
      ? (this.proDrillResult()?.totalPages ?? 0)
      : (this.drillResult()?.totalPages ?? 0);
    if (nextPage < 0 || nextPage >= total) return;
    this.drillPage.set(nextPage);
    this.loadDrilldown();
  }

  openEquipment(item: StatEquipmentItem): void {
    const segment = item.targetType === 'BLADE' ? 'blade' : 'rubber';
    this.router.navigate(['/', segment, item.slug]);
  }

  openLinkedEquipment(type: EquipmentTargetType, slug: string | null): void {
    if (!slug) return;
    const segment = type === 'BLADE' ? 'blade' : 'rubber';
    this.router.navigate(['/', segment, slug]);
  }

  isMatched(item: StatEquipmentItem): boolean {
    return this.favorites.isMatched(item.targetType, item.id);
  }

  toggleMatch(item: StatEquipmentItem): void {
    if (!this.auth.isLoggedIn()) {
      this.showToast('🔒 Connectez-vous (onglet Compte) pour enregistrer ce match');
      return;
    }
    const existing = this.favorites.findMatchEntry(item.targetType, item.id);
    if (existing) {
      this.favorites.removeMatch(existing.id);
      this.showToast('Match retiré de vos favoris');
      return;
    }
    const highlights = ['Statistiques'];
    if (item.playStyleCategory) highlights.push(formatCategory(item.playStyleCategory));
    this.favorites.addFromCatalog({
      targetType: item.targetType,
      targetId: item.id,
      searchQuery: this.selectedBucket()
        ? `Stats : ${this.selectedBucket()!.label}`
        : 'Ajouté depuis Statistiques',
      highlights,
      onSuccess: () => this.showToast('♥ Ajouté à vos Matchs'),
      onError: () => this.showToast('Impossible d’enregistrer ce match'),
    });
  }

  resolveImage(path: string | null | undefined): string {
    return this.api.resolveImageUrl(path);
  }

  // ---------- API calls ----------

  private loadFacetsAndSummary(): void {
    if (this.isProScope()) {
      if (!this.proFacets()) {
        this.api.getProStatsFacets().subscribe({
          next: (f) => this.proFacets.set(f),
          error: () => this.proFacets.set(null),
        });
      }
      this.reloadSummary();
      return;
    }

    this.api.getStatsFacets(this.equipmentTargetType()).subscribe({
      next: (f) => this.facets.set(f),
      error: () => this.facets.set(null),
    });
    this.reloadSummary();
  }

  private buildProFilter(): ProStatsFilterParams {
    return {
      tags: this.selectedProTags(),
      tagQuery: this.appliedProTagQuery(),
      gender: this.selectedProGender(),
      countries: this.selectedProCountries(),
      playingStyle: this.selectedProStyle(),
      grip: this.selectedProGrip(),
      dominantHand: this.selectedProHand(),
      maxWorldRanking: this.selectedMaxRank(),
      brands: this.selectedProBrands(),
      bladeModels: this.selectedProBladeModels(),
      fhRubberModels: this.selectedProFhModels(),
      bhRubberModels: this.selectedProBhModels(),
    };
  }

  private buildEquipFilter(): StatsFilterParams {
    const targetType = this.equipmentTargetType();
    const wRange = this.weightRanges.find((r) => r.id === this.selectedWeightRangeId());
    const hRange = this.hardnessRanges.find((r) => r.id === this.selectedHardnessRangeId());
    return {
      targetType,
      brands: this.selectedBrands(),
      categories: this.selectedCategories(),
      constructions: targetType === 'BLADE' ? this.selectedConstructions() : [],
      outerPly: targetType === 'BLADE' ? this.selectedOuterPly() : null,
      minWeightGrams: targetType === 'BLADE' ? (wRange?.min ?? null) : null,
      maxWeightGrams: targetType === 'BLADE' ? (wRange?.max ?? null) : null,
      rubberTypes: targetType === 'RUBBER' ? this.selectedRubberTypes() : [],
      tacky: targetType === 'RUBBER' ? this.selectedTacky() : null,
      minHardnessDegrees: targetType === 'RUBBER' ? (hRange?.min ?? null) : null,
      maxHardnessDegrees: targetType === 'RUBBER' ? (hRange?.max ?? null) : null,
      minRecentPopularity: this.minRecentPopularity(),
      onlyWithExpertReviews: this.onlyWithExpertReviews() ? true : null,
    };
  }

  reloadSummary(): void {
    this.loadingSummary.set(true);
    this.error.set(null);
    this.clearDrilldown();

    if (this.isProScope()) {
      this.api.getProStatsSummary(this.buildProFilter(), this.proGroupBy(), 8).subscribe({
        next: (res) => {
          this.proSummary.set(res);
          this.loadingSummary.set(false);
        },
        error: () => {
          this.error.set('Impossible de charger les statistiques joueurs pros.');
          this.loadingSummary.set(false);
        },
      });
      return;
    }

    this.api
      .getStatsSummary(this.buildEquipFilter(), this.groupBy(), this.metric(), 8)
      .subscribe({
        next: (res) => {
          this.summary.set(res);
          this.loadingSummary.set(false);
        },
        error: () => {
          this.error.set('Impossible de charger les statistiques. Vérifiez que le backend est démarré.');
          this.loadingSummary.set(false);
        },
      });
  }

  private loadDrilldown(): void {
    const bucket = this.selectedBucket();
    if (!bucket) return;
    this.loadingDrill.set(true);

    if (this.isProScope()) {
      this.api
        .getProStatsDrilldown({
          filter: this.buildProFilter(),
          groupBy: this.proGroupBy(),
          bucketKey: bucket.key,
          maxBuckets: 8,
          page: this.drillPage(),
          size: 12,
        })
        .subscribe({
          next: (page) => {
            this.proDrillResult.set(page);
            this.loadingDrill.set(false);
          },
          error: () => {
            this.loadingDrill.set(false);
          },
        });
      return;
    }

    this.api
      .getStatsDrilldown({
        filter: this.buildEquipFilter(),
        groupBy: this.groupBy(),
        metric: this.metric(),
        bucketKey: bucket.key,
        maxBuckets: 8,
        sortBy: this.drillSortBy(),
        page: this.drillPage(),
        size: 12,
      })
      .subscribe({
        next: (page) => {
          this.drillResult.set(page);
          this.loadingDrill.set(false);
        },
        error: () => {
          this.loadingDrill.set(false);
        },
      });
  }

  private showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => {
      if (this.toast() === msg) this.toast.set(null);
    }, 2400);
  }
}
