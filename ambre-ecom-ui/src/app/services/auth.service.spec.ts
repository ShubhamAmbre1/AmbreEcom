import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthResponse } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    authService = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('posts full name, email, username, and password when registering', () => {
    authService.register({
      fullName: 'Mandar Ambre',
      email: 'mandar@example.com',
      username: 'mandar',
      password: 'm@123'
    }).subscribe(response => {
      expect(response).toEqual({
        message: 'User Registered Successfully',
        isSuccess: true
      });
    });

    const request = http.expectOne('http://localhost:8080/core/auth/register');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      fullName: 'Mandar Ambre',
      email: 'mandar@example.com',
      username: 'mandar',
      password: 'm@123'
    });
    request.flush({
      message: 'User Registered Successfully',
      isSuccess: true
    });
  });

  it('stores login tokens and role from the auth response', () => {
    const response: AuthResponse = {
      accessToken: 'access-123',
      refreshToken: 'refresh-123',
      username: 'mandar',
      role: 'ROLE_USER'
    };

    authService.login({ username: 'mandar', password: 'm@123' }).subscribe();

    const request = http.expectOne('http://localhost:8080/core/auth/login');
    expect(request.request.body).toEqual({
      username: 'mandar',
      password: 'm@123'
    });
    request.flush(response);

    expect(authService.getAccessToken()).toBe('access-123');
    expect(authService.getRefreshToken()).toBe('refresh-123');
    expect(authService.getUsername()).toBe('mandar');
    expect(authService.getRole()).toBe('ROLE_USER');
    expect(localStorage.getItem('ambre-auth-session')).not.toBeNull();
  });

  it('migrates a tab-scoped session to shared storage', () => {
    const storedSession = JSON.stringify({
      accessToken: 'access-123',
      refreshToken: 'refresh-123',
      username: 'mandar',
      role: 'ROLE_USER'
    });
    sessionStorage.setItem('ambre-auth-session', storedSession);

    expect(authService.getUsername()).toBe('mandar');
    expect(localStorage.getItem('ambre-auth-session')).toBe(storedSession);
    expect(sessionStorage.getItem('ambre-auth-session')).toBeNull();
  });

  it('logs out with the refresh token and bearer access token', () => {
    authService.login({ username: 'mandar', password: 'm@123' }).subscribe();
    http.expectOne('http://localhost:8080/core/auth/login').flush({
      accessToken: 'access-123',
      refreshToken: 'refresh-123',
      username: 'mandar',
      role: 'ROLE_USER'
    });

    authService.logout().subscribe(response => {
      expect(response).toEqual({
        message: 'User logged out successfully',
        isSuccess: true
      });
    });

    const request = http.expectOne('http://localhost:8080/core/auth/logout');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ refreshToken: 'refresh-123' });
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-123');
    request.flush({
      message: 'User logged out successfully',
      isSuccess: true
    });

    expect(localStorage.getItem('ambre-auth-session')).toBeNull();
  });

  it('refreshes with the stored refresh token', () => {
    authService.login({ username: 'mandar', password: 'm@123' }).subscribe();
    http.expectOne('http://localhost:8080/core/auth/login').flush({
      accessToken: 'access-old',
      refreshToken: 'refresh-old',
      username: 'mandar',
      role: 'ROLE_USER'
    });

    authService.refreshSession().subscribe();

    const request = http.expectOne('http://localhost:8080/auth/refresh');
    expect(request.request.body).toEqual({ refreshToken: 'refresh-old' });
    request.flush({
      accessToken: 'access-new',
      refreshToken: 'refresh-new',
      username: 'mandar',
      role: 'ROLE_USER'
    });

    expect(authService.getAccessToken()).toBe('access-new');
    expect(authService.getRefreshToken()).toBe('refresh-new');
  });
});
