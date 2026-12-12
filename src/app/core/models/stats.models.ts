import {
  BladeConstruction,
  EquipmentCategory,
  EquipmentTargetType,
  ProGrip,
  ProPlayingStyle,
  RubberType,
} from './equipment.models';

export type StatsScope = 'PRO' | EquipmentTargetType;

export type ProStatDimension =
  | 'ALL_BRANDS'
  | 'BLADE_BRAND'
  | 'BLADE_MODEL'
  | 'FH_RUBBER_BRAND'
  | 'FH_RUBBER_MODEL'
  | 'BH_RUBBER_BRAND'
  | 'BH_RUBBER_MODEL'
  | 'PLAY_STYLE_TAG'
  | 'COUNTRY'
  | 'PLAYING_STYLE'
  | 'GRIP'
  | 'GENDER';

export type DominantHand = 'RIGHT' | 'LEFT';

export interface ProStatsFacets {
  tags: string[];
  countries: string[];
  brands: string[];
  bladeModels: string[];
  fhRubberModels: string[];
  bhRubberModels: string[];
}

export interface ProStatsKpis {
  totalPlayers: number;
  rankedPlayers: number;
  withFullRacketPct: number;
  avgAge: number | null;
}

export interface ProStatsPlayerItem {
  id: string;
  slug: string;
  name: string;
  gender: string | null;
  country: string | null;
  worldRanking: number | null;
  imagePath: string | null;
  playingStyle: ProPlayingStyle | null;
  grip: ProGrip | null;
  playStyleTags: string[];
  bladeName: string | null;
  bladeSlug: string | null;
  forehandRubberName: string | null;
  forehandRubberSlug: string | null;
  backhandRubberName: string | null;
  backhandRubberSlug: string | null;
}

export interface ProStatsSummary {
  groupBy: ProStatDimension;
  recommendedChart: ChartHint;
  totalMatching: number;
  kpis: ProStatsKpis;
  buckets: StatBucket[];
  topPlayers: ProStatsPlayerItem[];
}

export interface ProStatsFilterParams {
  tags?: string[];
  tagQuery?: string | null;
  gender?: string | null;
  countries?: string[];
  playingStyle?: ProPlayingStyle | null;
  grip?: ProGrip | null;
  dominantHand?: DominantHand | null;
  maxWorldRanking?: number | null;
  brands?: string[];
  bladeBrands?: string[];
  fhBrands?: string[];
  bhBrands?: string[];
  bladeModels?: string[];
  fhRubberModels?: string[];
  bhRubberModels?: string[];
}

export type StatDimension =
  | 'BRAND'
  | 'CATEGORY'
  | 'CONSTRUCTION'
  | 'GRIP_CATEGORY'
  | 'PLY_COUNT'
  | 'OUTER_PLY'
  | 'WEIGHT_BUCKET'
  | 'RUBBER_TYPE'
  | 'HARDNESS_BUCKET'
  | 'TACKY'
  | 'POPULARITY_TIER'
  | 'HAS_EXPERT_REVIEW';

export type StatMetric = 'COUNT' | 'ESTIMATED_SALES' | 'AVG_RECENT_POPULARITY';

export type ChartHint = 'HORIZONTAL_BAR' | 'DONUT';

export type StatsSortBy = 'RECENT_POPULARITY' | 'ESTIMATED_SALES' | 'NAME';

export interface StatBucket {
  key: string;
  label: string;
  count: number;
  metricValue: number;
  percentage: number;
  avgRecentPopularity: number | null;
  totalEstimatedSales: number;
  isOther: boolean;
}

export interface StatsKpis {
  totalEstimatedSales: number;
  avgRecentPopularity: number | null;
  avgWeightGrams: number | null;
  avgHardnessDegrees: number | null;
  expertReviewCoveragePct: number;
}

export interface StatEquipmentItem {
  id: string;
  targetType: EquipmentTargetType;
  slug: string;
  brand: string;
  name: string;
  playStyleCategory: EquipmentCategory | null;
  subtitle: string;
  imagePath: string | null;
  estimatedSales: number | null;
  recentPopularity: number | null;
  hasExpertReview: boolean;
}

export interface StatsSummary {
  targetType: EquipmentTargetType;
  groupBy: StatDimension;
  metric: StatMetric;
  recommendedChart: ChartHint;
  totalMatching: number;
  kpis: StatsKpis;
  buckets: StatBucket[];
  topItems: StatEquipmentItem[];
}

export interface StatsFacets {
  targetType: EquipmentTargetType;
  brands: string[];
  gripCategories: string[];
  outerPlies: string[];
  minWeightGrams: number | null;
  maxWeightGrams: number | null;
  minHardnessDegrees: number | null;
  maxHardnessDegrees: number | null;
}

export interface StatsFilterParams {
  targetType: EquipmentTargetType;
  brands?: string[];
  categories?: EquipmentCategory[];
  constructions?: BladeConstruction[];
  gripCategories?: string[];
  outerPly?: string | null;
  minWeightGrams?: number | null;
  maxWeightGrams?: number | null;
  rubberTypes?: RubberType[];
  tacky?: boolean | null;
  minHardnessDegrees?: number | null;
  maxHardnessDegrees?: number | null;
  minRecentPopularity?: number | null;
  onlyWithExpertReviews?: boolean | null;
}

export const CHART_PALETTE = [
  '#2563eb', // Blue
  '#ea580c', // Orange (brand accent)
  '#16a34a', // Emerald
  '#9333ea', // Purple
  '#db2777', // Pink
  '#0891b2', // Cyan
  '#d97706', // Amber
  '#4f46e5', // Indigo
  '#64748b', // Slate (Autres)
];

export function formatCompactNumber(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    const str = m >= 10 ? Math.round(m).toString() : m.toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${str} M`;
  }
  if (value >= 10_000) {
    return `${Math.round(value / 1_000)} k`;
  }
  return Math.round(value).toLocaleString('fr-FR');
}

export function formatStatMetricValue(bucket: StatBucket, metric: StatMetric): string {
  if (metric === 'AVG_RECENT_POPULARITY') {
    return `${bucket.metricValue.toFixed(1).replace('.', ',')}/10`;
  }
  if (metric === 'ESTIMATED_SALES') {
    return `~${formatCompactNumber(bucket.metricValue)}`;
  }
  return `${bucket.count}`;
}
