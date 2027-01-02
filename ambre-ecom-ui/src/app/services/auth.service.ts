import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../environment';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  fullName: string;
  email: string;
}

export interface RegisterResponse {
  message: string;
  isSuccess: boolean;
}

export interface LogoutResponse {
  message: string;
  isSuccess: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  username: string;
  role: string;
}

export interface ErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}

interface StoredAuthSession {
  accessToken: string;
  refreshToken: string;
  username: string;
  role: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;
  private readonly sessionKey = 'ambre-auth-session';

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/core/auth/login`,
      request,
      { withCredentials: true }
    ).pipe(tap(response => this.storeSession(response)));
  }

  register(request: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(
      `${this.apiUrl}/core/auth/register`,
      request
    );
  }

  logout(): Observable<LogoutResponse> {
    const accessToken = this.getAccessToken();
    const refreshToken = this.getRefreshToken();
    if (!accessToken || !refreshToken) {
      return throwError(() => new Error('No active auth session to log out'));
    }

    return this.http.post<LogoutResponse>(
      `${this.apiUrl}/core/auth/logout`,
      { refreshToken },
      { headers: { Authorization: `Bearer ${accessToken}` } }
    ).pipe(tap(response => {
      if (response.isSuccess) {
        this.clearSession();
      }
    }));
  }

  refresh(refreshToken: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/auth/refresh`,
      { refreshToken }
    ).pipe(tap(response => this.storeSession(response)));
  }

  refreshSession(): Observable<AuthResponse> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token available'));
    }
    return this.refresh(refreshToken);
  }

  getAccessToken(): string | null {
    return this.getSession()?.accessToken ?? null;
  }

  isAccessTokenValid(): boolean {
    const expiry = this.getAccessTokenExpiry();
    return expiry !== null && expiry > Date.now();
  }

  isAccessTokenExpired(): boolean {
    const expiry = this.getAccessTokenExpiry();
    return expiry !== null && expiry <= Date.now();
  }

  getRefreshToken(): string | null {
    return this.getSession()?.refreshToken ?? null;
  }

  getUsername(): string | null {
    return this.getSession()?.username ?? null;
  }

  getRole(): string | null {
    return this.getSession()?.role ?? null;
  }

  clearSession(): void {
    localStorage.removeItem(this.sessionKey);
  }

  loginWithOAuth(provider: 'google' | 'github'): void {
    window.location.href =
      `${this.apiUrl}/oauth2/authorization/${provider}`;
  }

  private storeSession(response: AuthResponse): void {
    const session: StoredAuthSession = {
      accessToken: response.accessToken,
      refreshToken: response.refreshToken,
      username: response.username,
      role: response.role
    };
    localStorage.setItem(this.sessionKey, JSON.stringify(session));
  }

  private getSession(): StoredAuthSession | null {
    let storedSession = localStorage.getItem(this.sessionKey);
    if (!storedSession) {
      storedSession = sessionStorage.getItem(this.sessionKey);
      if (!storedSession) {
        return null;
      }
      localStorage.setItem(this.sessionKey, storedSession);
      sessionStorage.removeItem(this.sessionKey);
    }
    try {
      return JSON.parse(storedSession) as StoredAuthSession;
    } catch (error) {
      if (error instanceof SyntaxError) {
        localStorage.removeItem(this.sessionKey);
        return null;
      }
      throw error;
    }
  }

  private getAccessTokenExpiry(): number | null {
    const token = this.getAccessToken();
    if (!token) {
      return null;
    }

    const payloadPart = token.split('.')[1];
    if (!payloadPart) {
      return null;
    }

    try {
      const normalizedPayload = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
      const paddedPayload = normalizedPayload.padEnd(
        normalizedPayload.length + ((4 - normalizedPayload.length % 4) % 4),
        '='
      );
      const payload = JSON.parse(atob(paddedPayload)) as { exp?: unknown };
      return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
    } catch {
      return null;
    }
  }
}