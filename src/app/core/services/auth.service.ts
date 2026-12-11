import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export type UserRole = 'USER' | 'REVIEWER' | 'ADMIN';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  credentials: string | null;
  roles: UserRole[];
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

const TOKEN_KEY = 'pingmatch_auth_token_v1';
const USER_KEY = 'pingmatch_auth_user_v1';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && req.url.includes('/api/')) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }
  return next(req);
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.backendUrl;

  private readonly userSignal = signal<UserProfile | null>(this.loadStoredUser());
  private readonly tokenSignal = signal<string | null>(localStorage.getItem(TOKEN_KEY));

  readonly user = this.userSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.userSignal() !== null && this.tokenSignal() !== null);
  readonly isReviewer = computed(() => this.userSignal()?.roles.includes('REVIEWER') ?? false);
  readonly isAdmin = computed(() => this.userSignal()?.roles.includes('ADMIN') ?? false);

  constructor() {
    if (this.tokenSignal()) {
      this.refreshMe().subscribe({
        error: () => this.logout(),
      });
    }
  }

  login(username: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/api/auth/login`, { username, password })
      .pipe(tap((res) => this.storeSession(res)));
  }

  register(username: string, password: string, displayName?: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/api/auth/register`, { username, password, displayName })
      .pipe(tap((res) => this.storeSession(res)));
  }

  refreshMe(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.baseUrl}/api/auth/me`).pipe(
      tap((u) => {
        this.userSignal.set(u);
        localStorage.setItem(USER_KEY, JSON.stringify(u));
      })
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.tokenSignal.set(null);
    this.userSignal.set(null);
  }

  private storeSession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    this.tokenSignal.set(res.token);
    this.userSignal.set(res.user);
  }

  private loadStoredUser(): UserProfile | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  }
}
