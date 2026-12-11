export type EquipmentTargetType = 'BLADE' | 'RUBBER';

export type SimilarityModifier = 'SIMILAR' | 'MORE_CONTROL' | 'FASTER' | 'LIGHTER';

export type EquipmentCategory =
  | 'DEF'
  | 'ALL_MINUS'
  | 'ALL'
  | 'ALL_PLUS'
  | 'OFF_MINUS'
  | 'OFF'
  | 'OFF_PLUS';

export type BladeConstruction =
  | 'ALL_WOOD'
  | 'ALL_WOOD_BALSA'
  | 'INNER_COMPOSITE'
  | 'OUTER_COMPOSITE'
  | 'COMPOSITE'
  | 'SINGLE_PLY';

export type RubberType =
  | 'BACKSIDE'
  | 'SHORT_PIPS'
  | 'MEDIUM_PIPS'
  | 'LONG_PIPS'
  | 'ANTI_SPIN';

export type ReviewAuthorType = 'MANUFACTURER' | 'COACH' | 'PRO_PLAYER' | 'REVIEWER';

export interface RatingsDto {
  speed: number | null;
  spin: number | null;
  control: number | null;
  stiffness: number | null;
}

export interface BladeCompositionDto {
  construction: BladeConstruction | null;
  plyCount: number | null;
  plies: string[];
  detectedPlies?: string[];
  pliesSummary: string | null;
}

export interface ReviewDto {
  id: string | null;
  authorType: ReviewAuthorType;
  authorDisplayName: string;
  authorCredentials: string | null;
  recommendedPlayStyle: string | null;
  content: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface BladeSummary {
  id: string;
  slug: string;
  brand: string;
  name: string;
  gripCategory: string | null;
  playStyleCategory: EquipmentCategory | null;
  construction: BladeConstruction | null;
  plyCount: number | null;
  weightGrams: number | null;
  imagePath: string | null;
  hasManufacturerReview: boolean;
  expertReviewCount: number;
}

export interface BladeDetail {
  id: string | null;
  slug: string;
  brand: string;
  name: string;
  gripCategory: string | null;
  playStyleCategory: EquipmentCategory | null;
  composition: BladeCompositionDto;
  ratings: RatingsDto;
  weightGrams: number | null;
  thicknessMm: number | null;
  availableHandles: string[];
  imagePath: string | null;
  metadata: Record<string, string>;
  reviews: ReviewDto[];
}

export interface RubberSummary {
  id: string;
  slug: string;
  brand: string;
  name: string;
  type: RubberType;
  playStyleCategory: EquipmentCategory | null;
  hardness: string | null;
  tacky: boolean;
  imagePath: string | null;
  hasManufacturerReview: boolean;
  expertReviewCount: number;
}

export interface RubberDetail {
  id: string | null;
  slug: string;
  brand: string;
  name: string;
  type: RubberType;
  playStyleCategory: EquipmentCategory | null;
  hardness: string | null;
  ratings: RatingsDto;
  availableThicknesses: string[];
  tacky: boolean;
  imagePath: string | null;
  metadata: Record<string, string>;
  reviews: ReviewDto[];
}

export interface MatchInfo {
  matchPercentage: number;
  matchedHighlights: string[];
}

export interface EquipmentCardMatch {
  targetType: EquipmentTargetType;
  blade: BladeDetail | null;
  rubber: RubberDetail | null;
  reviews: ReviewDto[];
  matchInfo: MatchInfo;
}

export interface SavedMatchEntry {
  id: string;
  searchQuery: string;
  savedAt: string;
  card: EquipmentCardMatch;
}

export const CATEGORY_OPTIONS: { value: EquipmentCategory; label: string }[] = [
  { value: 'DEF', label: 'DEF' },
  { value: 'ALL_MINUS', label: 'ALL-' },
  { value: 'ALL', label: 'ALL' },
  { value: 'ALL_PLUS', label: 'ALL+' },
  { value: 'OFF_MINUS', label: 'OFF-' },
  { value: 'OFF', label: 'OFF' },
  { value: 'OFF_PLUS', label: 'OFF+' },
];

export const CONSTRUCTION_OPTIONS: { value: BladeConstruction; label: string }[] = [
  { value: 'ALL_WOOD', label: 'Tout bois' },
  { value: 'ALL_WOOD_BALSA', label: 'Balsa' },
  { value: 'INNER_COMPOSITE', label: 'Carbone interne' },
  { value: 'OUTER_COMPOSITE', label: 'Carbone externe' },
  { value: 'COMPOSITE', label: 'Composite' },
  { value: 'SINGLE_PLY', label: 'Monoplis' },
];

export const RUBBER_TYPE_OPTIONS: { value: RubberType; label: string }[] = [
  { value: 'BACKSIDE', label: 'Backside' },
  { value: 'SHORT_PIPS', label: 'Picot court' },
  { value: 'MEDIUM_PIPS', label: 'Picot mi-long' },
  { value: 'LONG_PIPS', label: 'Picot long' },
  { value: 'ANTI_SPIN', label: 'Antitop' },
];

export const EXPERT_AUTHOR_TYPE_OPTIONS: { value: ReviewAuthorType; label: string }[] = [
  { value: 'COACH', label: 'Entraîneur' },
  { value: 'PRO_PLAYER', label: 'Joueur Pro' },
  { value: 'REVIEWER', label: 'Testeur / Reviewer' },
];

export function formatCategory(cat: EquipmentCategory | null | undefined): string {
  if (!cat) return '';
  return CATEGORY_OPTIONS.find((c) => c.value === cat)?.label ?? cat;
}

export function formatConstruction(c: BladeConstruction | null | undefined): string {
  if (!c) return '';
  return CONSTRUCTION_OPTIONS.find((o) => o.value === c)?.label ?? c;
}

export function formatRubberType(t: RubberType | null | undefined): string {
  if (!t) return '';
  return RUBBER_TYPE_OPTIONS.find((o) => o.value === t)?.label ?? t;
}

export function formatAuthorType(t: ReviewAuthorType): string {
  switch (t) {
    case 'MANUFACTURER':
      return 'Constructeur';
    case 'COACH':
      return 'Entraîneur';
    case 'PRO_PLAYER':
      return 'Joueur Pro';
    default:
      return 'Reviewer';
  }
}

export function parseEstimatedSales(metadata: Record<string, string> | null | undefined): number | null {
  if (!metadata) return null;
  const raw = metadata['estimatedSales'];
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[\s\u00A0_~+]/g, '');
  if (!cleaned) return null;
  if (cleaned.endsWith('m')) {
    const v = Number(cleaned.slice(0, -1).replace(',', '.'));
    return Number.isFinite(v) && v > 0 ? Math.round(v * 1_000_000) : null;
  }
  if (cleaned.endsWith('k')) {
    const v = Number(cleaned.slice(0, -1).replace(',', '.'));
    return Number.isFinite(v) && v > 0 ? Math.round(v * 1_000) : null;
  }
  const digits = cleaned.replace(/[,.]/g, '');
  const val = Number.parseInt(digits, 10);
  return Number.isFinite(val) && val > 0 ? val : null;
}

export function formatEstimatedSales(sales: number | null | undefined): string {
  if (sales == null || !Number.isFinite(sales) || sales <= 0) return '';
  if (sales >= 1_000_000) {
    const millions = sales / 1_000_000;
    const formatted = millions >= 10
      ? Math.round(millions).toString()
      : millions.toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `~${formatted} M ex.`;
  }
  return `~${sales.toLocaleString('fr-FR')} ex.`;
}

export function formatEstimatedSalesFull(sales: number | null | undefined): string {
  if (sales == null || !Number.isFinite(sales) || sales <= 0) return '';
  return `~${sales.toLocaleString('fr-FR')} exemplaires`;
}

export function parseRecentPopularity(metadata: Record<string, string> | null | undefined): number | null {
  if (!metadata) return null;
  const raw = metadata['recentPopularity'];
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace('/10', '')
    .replace(/\s+/g, '')
    .replace(',', '.');
  const val = Number(cleaned);
  if (!Number.isFinite(val) || val < 0 || val > 10) return null;
  return Math.round(val * 10) / 10;
}

export function formatRecentPopularity(score: number | null | undefined): string {
  if (score == null || !Number.isFinite(score)) return '';
  return `${score.toFixed(1).replace('.', ',')}/10`;
}
