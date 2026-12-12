import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BladeConstruction,
  BladeDetail,
  BladeSummary,
  EquipmentCardMatch,
  EquipmentCategory,
  EquipmentTargetType,
  PageResult,
  ProGender,
  ProGrip,
  ProPlayerDetail,
  ProPlayerSummary,
  ProPlayingStyle,
  RubberDetail,
  RubberSummary,
  RubberType,
  SavedMatchEntry,
  SimilarityModifier,
} from '../models/equipment.models';
import {
  ProStatDimension,
  ProStatsFacets,
  ProStatsFilterParams,
  ProStatsPlayerItem,
  ProStatsSummary,
  StatDimension,
  StatEquipmentItem,
  StatMetric,
  StatsFacets,
  StatsFilterParams,
  StatsSortBy,
  StatsSummary,
} from '../models/stats.models';
import { UserProfile, UserRole } from './auth.service';

@Injectable({ providedIn: 'root' })
export class EquipmentApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.backendUrl;

  resolveImageUrl(imagePath: string | null | undefined): string {
    if (!imagePath) return '';
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    const cleanPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
    return `${this.baseUrl}${cleanPath}`;
  }

  searchBlades(filters: {
    query?: string;
    brand?: string;
    category?: EquipmentCategory | '';
    construction?: BladeConstruction | '';
    maxWeightGrams?: number | null;
    page: number;
    size: number;
  }): Observable<PageResult<BladeSummary>> {
    let params = new HttpParams().set('page', filters.page).set('size', filters.size);
    if (filters.query?.trim()) params = params.set('query', filters.query.trim());
    if (filters.brand) params = params.set('brand', filters.brand);
    if (filters.category) params = params.set('category', filters.category);
    if (filters.construction) params = params.set('construction', filters.construction);
    if (filters.maxWeightGrams) params = params.set('maxWeightGrams', filters.maxWeightGrams);
    return this.http.get<PageResult<BladeSummary>>(`${this.baseUrl}/api/admin/blades`, { params });
  }

  getBladeBrands(): Observable<string[]> {
    return this.http.get<string[]>(`${this.baseUrl}/api/admin/blades/brands`);
  }

  getBladeDetail(id: string): Observable<BladeDetail> {
    return this.http.get<BladeDetail>(`${this.baseUrl}/api/admin/blades/${id}`);
  }

  getBladeBySlug(slug: string): Observable<BladeDetail> {
    return this.http.get<BladeDetail>(`${this.baseUrl}/api/equipment/blade/${encodeURIComponent(slug)}`);
  }

  saveBlade(detail: BladeDetail): Observable<BladeDetail> {
    if (detail.id) {
      return this.http.put<BladeDetail>(`${this.baseUrl}/api/admin/blades/${detail.id}`, detail);
    }
    return this.http.post<BladeDetail>(`${this.baseUrl}/api/admin/blades`, detail);
  }

  searchRubbers(filters: {
    query?: string;
    brand?: string;
    type?: RubberType | '';
    category?: EquipmentCategory | '';
    page: number;
    size: number;
  }): Observable<PageResult<RubberSummary>> {
    let params = new HttpParams().set('page', filters.page).set('size', filters.size);
    if (filters.query?.trim()) params = params.set('query', filters.query.trim());
    if (filters.brand) params = params.set('brand', filters.brand);
    if (filters.type) params = params.set('type', filters.type);
    if (filters.category) params = params.set('category', filters.category);
    return this.http.get<PageResult<RubberSummary>>(`${this.baseUrl}/api/admin/rubbers`, { params });
  }

  getRubberBrands(): Observable<string[]> {
    return this.http.get<string[]>(`${this.baseUrl}/api/admin/rubbers/brands`);
  }

  getRubberDetail(id: string): Observable<RubberDetail> {
    return this.http.get<RubberDetail>(`${this.baseUrl}/api/admin/rubbers/${id}`);
  }

  getRubberBySlug(slug: string): Observable<RubberDetail> {
    return this.http.get<RubberDetail>(`${this.baseUrl}/api/equipment/rubber/${encodeURIComponent(slug)}`);
  }

  saveRubber(detail: RubberDetail): Observable<RubberDetail> {
    if (detail.id) {
      return this.http.put<RubberDetail>(`${this.baseUrl}/api/admin/rubbers/${detail.id}`, detail);
    }
    return this.http.post<RubberDetail>(`${this.baseUrl}/api/admin/rubbers`, detail);
  }

  discoverCards(filters: {
    query: string;
    targetType: EquipmentTargetType;
    limit?: number;
  }): Observable<EquipmentCardMatch[]> {
    let params = new HttpParams()
      .set('targetType', filters.targetType)
      .set('limit', filters.limit ?? 20);
    if (filters.query?.trim()) params = params.set('query', filters.query.trim());
    return this.http.get<EquipmentCardMatch[]>(`${this.baseUrl}/api/discover`, { params });
  }

  findSimilarCards(
    targetType: EquipmentTargetType,
    id: string,
    modifier: SimilarityModifier = 'SIMILAR',
    limit = 20
  ): Observable<EquipmentCardMatch[]> {
    const params = new HttpParams()
      .set('targetType', targetType)
      .set('id', id)
      .set('modifier', modifier)
      .set('limit', limit);
    return this.http.get<EquipmentCardMatch[]>(`${this.baseUrl}/api/discover/similar`, { params });
  }

  listMyMatches(): Observable<SavedMatchEntry[]> {
    return this.http.get<SavedMatchEntry[]>(`${this.baseUrl}/api/matches`);
  }

  saveMatch(payload: {
    searchQuery: string;
    targetType: EquipmentTargetType;
    targetId: string;
    matchPercentage: number;
    matchedHighlights: string[];
  }): Observable<SavedMatchEntry> {
    return this.http.post<SavedMatchEntry>(`${this.baseUrl}/api/matches`, payload);
  }

  deleteMatch(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/matches/${id}`);
  }

  searchUsers(username: string, page = 0, size = 20): Observable<PageResult<UserProfile>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (username.trim()) params = params.set('username', username.trim());
    return this.http.get<PageResult<UserProfile>>(`${this.baseUrl}/api/admin/users`, { params });
  }

  updateUserRoles(userId: string, roles: UserRole[], credentials: string | null): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.baseUrl}/api/admin/users/${userId}/roles`, {
      roles,
      credentials,
    });
  }

  searchProPlayers(filters: {
    q?: string;
    gender?: ProGender | '';
    style?: ProPlayingStyle | '';
    grip?: ProGrip | '';
    country?: string;
    page: number;
    size: number;
  }): Observable<PageResult<ProPlayerSummary>> {
    let params = new HttpParams().set('page', filters.page).set('size', filters.size);
    if (filters.q?.trim()) params = params.set('q', filters.q.trim());
    if (filters.gender) params = params.set('gender', filters.gender);
    if (filters.style) params = params.set('style', filters.style);
    if (filters.grip) params = params.set('grip', filters.grip);
    if (filters.country) params = params.set('country', filters.country);
    return this.http.get<PageResult<ProPlayerSummary>>(`${this.baseUrl}/api/players`, { params });
  }

  getProPlayerBySlug(slug: string): Observable<ProPlayerDetail> {
    return this.http.get<ProPlayerDetail>(`${this.baseUrl}/api/players/${encodeURIComponent(slug)}`);
  }

  getProPlayerCountries(): Observable<string[]> {
    return this.http.get<string[]>(`${this.baseUrl}/api/players/countries`);
  }

  // ---------- Statistics ----------

  getStatsFacets(targetType: EquipmentTargetType): Observable<StatsFacets> {
    const params = new HttpParams().set('targetType', targetType);
    return this.http.get<StatsFacets>(`${this.baseUrl}/api/stats/facets`, { params });
  }

  getStatsSummary(
    filter: StatsFilterParams,
    groupBy: StatDimension,
    metric: StatMetric,
    maxBuckets = 8
  ): Observable<StatsSummary> {
    let params = this.buildStatsFilterParams(filter)
      .set('groupBy', groupBy)
      .set('metric', metric)
      .set('maxBuckets', maxBuckets);
    return this.http.get<StatsSummary>(`${this.baseUrl}/api/stats/summary`, { params });
  }

  getStatsDrilldown(paramsInput: {
    filter: StatsFilterParams;
    groupBy: StatDimension;
    metric: StatMetric;
    bucketKey: string | null;
    maxBuckets?: number;
    sortBy?: StatsSortBy;
    page?: number;
    size?: number;
  }): Observable<PageResult<StatEquipmentItem>> {
    let params = this.buildStatsFilterParams(paramsInput.filter)
      .set('groupBy', paramsInput.groupBy)
      .set('metric', paramsInput.metric)
      .set('maxBuckets', paramsInput.maxBuckets ?? 8)
      .set('sortBy', paramsInput.sortBy ?? 'RECENT_POPULARITY')
      .set('page', paramsInput.page ?? 0)
      .set('size', paramsInput.size ?? 15);
    if (paramsInput.bucketKey) {
      params = params.set('bucketKey', paramsInput.bucketKey);
    }
    return this.http.get<PageResult<StatEquipmentItem>>(`${this.baseUrl}/api/stats/drilldown`, { params });
  }

  private buildStatsFilterParams(filter: StatsFilterParams): HttpParams {
    let params = new HttpParams().set('targetType', filter.targetType);
    for (const b of filter.brands ?? []) params = params.append('brands', b);
    for (const c of filter.categories ?? []) params = params.append('categories', c);
    for (const co of filter.constructions ?? []) params = params.append('constructions', co);
    for (const g of filter.gripCategories ?? []) params = params.append('gripCategories', g);
    if (filter.outerPly) params = params.set('outerPly', filter.outerPly);
    if (filter.minWeightGrams != null) params = params.set('minWeightGrams', filter.minWeightGrams);
    if (filter.maxWeightGrams != null) params = params.set('maxWeightGrams', filter.maxWeightGrams);
    for (const rt of filter.rubberTypes ?? []) params = params.append('rubberTypes', rt);
    if (filter.tacky != null) params = params.set('tacky', String(filter.tacky));
    if (filter.minHardnessDegrees != null) params = params.set('minHardnessDegrees', filter.minHardnessDegrees);
    if (filter.maxHardnessDegrees != null) params = params.set('maxHardnessDegrees', filter.maxHardnessDegrees);
    if (filter.minRecentPopularity != null) params = params.set('minRecentPopularity', filter.minRecentPopularity);
    if (filter.onlyWithExpertReviews) params = params.set('onlyWithExpertReviews', 'true');
    return params;
  }

  getProStatsFacets(): Observable<ProStatsFacets> {
    return this.http.get<ProStatsFacets>(`${this.baseUrl}/api/stats/pro/facets`);
  }

  getProStatsSummary(
    filter: ProStatsFilterParams,
    groupBy: ProStatDimension,
    maxBuckets = 8
  ): Observable<ProStatsSummary> {
    const params = this.buildProStatsFilterParams(filter)
      .set('groupBy', groupBy)
      .set('maxBuckets', maxBuckets);
    return this.http.get<ProStatsSummary>(`${this.baseUrl}/api/stats/pro/summary`, { params });
  }

  getProStatsDrilldown(paramsInput: {
    filter: ProStatsFilterParams;
    groupBy: ProStatDimension;
    bucketKey: string | null;
    maxBuckets?: number;
    page?: number;
    size?: number;
  }): Observable<PageResult<ProStatsPlayerItem>> {
    let params = this.buildProStatsFilterParams(paramsInput.filter)
      .set('groupBy', paramsInput.groupBy)
      .set('maxBuckets', paramsInput.maxBuckets ?? 8)
      .set('page', paramsInput.page ?? 0)
      .set('size', paramsInput.size ?? 12);
    if (paramsInput.bucketKey) {
      params = params.set('bucketKey', paramsInput.bucketKey);
    }
    return this.http.get<PageResult<ProStatsPlayerItem>>(`${this.baseUrl}/api/stats/pro/drilldown`, { params });
  }

  private buildProStatsFilterParams(filter: ProStatsFilterParams): HttpParams {
    let params = new HttpParams();
    for (const t of filter.tags ?? []) params = params.append('tags', t);
    if (filter.tagQuery?.trim()) params = params.set('tagQuery', filter.tagQuery.trim());
    if (filter.gender) params = params.set('gender', filter.gender);
    for (const c of filter.countries ?? []) params = params.append('countries', c);
    if (filter.playingStyle) params = params.set('playingStyle', filter.playingStyle);
    if (filter.grip) params = params.set('grip', filter.grip);
    if (filter.dominantHand) params = params.set('dominantHand', filter.dominantHand);
    if (filter.maxWorldRanking != null) params = params.set('maxWorldRanking', filter.maxWorldRanking);
    for (const b of filter.brands ?? []) params = params.append('brands', b);
    for (const b of filter.bladeBrands ?? []) params = params.append('bladeBrands', b);
    for (const b of filter.fhBrands ?? []) params = params.append('fhBrands', b);
    for (const b of filter.bhBrands ?? []) params = params.append('bhBrands', b);
    for (const m of filter.bladeModels ?? []) params = params.append('bladeModels', m);
    for (const m of filter.fhRubberModels ?? []) params = params.append('fhRubberModels', m);
    for (const m of filter.bhRubberModels ?? []) params = params.append('bhRubberModels', m);
    return params;
  }
}
