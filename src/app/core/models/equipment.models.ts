export type EquipmentTargetType = 'BLADE' | 'RUBBER';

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
