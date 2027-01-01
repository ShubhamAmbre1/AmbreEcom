import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree
} from '@angular/router';
import { provideRouter } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { adminGuard, authGuard, homeRedirect } from './auth.guard';

describe('auth guards', () => {
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    });
  });

  afterEach(() => localStorage.clear());

  it('redirects authenticated users opening the home route to products', () => {
    storeSession('ROLE_USER', createJwt(Date.now() + 60_000));

    const destination = TestBed.runInInjectionContext(() =>
      homeRedirect(route)
    );

    expect(destination).toBe('/products');
  });

  it('redirects unauthenticated users opening the home route to login', () => {
    const destination = TestBed.runInInjectionContext(() =>
      homeRedirect(route)
    );

    expect(destination).toBe('/login');
  });

  it('redirects unauthenticated users to login', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard(route, state)
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('allows authenticated users to access customer pages', () => {
    storeSession('ROLE_USER', createJwt(Date.now() + 60_000));

    const result = TestBed.runInInjectionContext(() =>
      authGuard(route, state)
    );

    expect(result).toBe(true);
  });

  it('redirects a customer away from admin pages', () => {
    storeSession('ROLE_USER', createJwt(Date.now() + 60_000));

    const result = TestBed.runInInjectionContext(() =>
      adminGuard(route, state)
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/dashboard');
  });

  it('allows an admin to access admin pages', () => {
    storeSession('ROLE_ADMIN', createJwt(Date.now() + 60_000));

    const result = TestBed.runInInjectionContext(() =>
      adminGuard(route, state)
    );

    expect(result).toBe(true);
  });

  it('refreshes an expired access token before allowing access', async () => {
    storeSession('ROLE_USER', createJwt(Date.now() - 60_000));

    const result = TestBed.runInInjectionContext(() =>
      authGuard(route, state)
    ) as Observable<true | UrlTree>;
    const allowed = firstValueFrom(result);

    const request = TestBed.inject(HttpTestingController)
      .expectOne('http://localhost:8080/auth/refresh');
    expect(request.request.body).toEqual({ refreshToken: 'refresh-token' });
    request.flush({
      accessToken: createJwt(Date.now() + 60_000),
      refreshToken: 'refresh-new',
      username: 'test-user',
      role: 'ROLE_USER'
    });

    expect(await allowed).toBe(true);
  });

  it('redirects to login when refresh fails', async () => {
    storeSession('ROLE_USER', createJwt(Date.now() - 60_000));

    const result = TestBed.runInInjectionContext(() =>
      authGuard(route, state)
    ) as Observable<true | UrlTree>;
    const navigation = firstValueFrom(result);

    TestBed.inject(HttpTestingController)
      .expectOne('http://localhost:8080/auth/refresh')
      .flush(
        { message: 'Refresh token expired' },
        { status: 401, statusText: 'Unauthorized' }
      );

    const destination = await navigation;
    expect(destination).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(destination as UrlTree)).toBe('/login');
  });

  function storeSession(role: string, accessToken = 'access-token'): void {
    localStorage.setItem('ambre-auth-session', JSON.stringify({
      accessToken,
      refreshToken: 'refresh-token',
      username: 'test-user',
      role
    }));
  }

  function createJwt(expiry: number): string {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(JSON.stringify({ exp: Math.floor(expiry / 1000) }));
    return `${header}.${payload}.signature`;
  }
});
