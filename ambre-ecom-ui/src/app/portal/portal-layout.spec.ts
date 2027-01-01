import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PortalLayout } from './portal-layout';

describe('PortalLayout', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('ambre-auth-session', JSON.stringify({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      username: 'mandar',
      role: 'ROLE_USER'
    }));
  });

  afterEach(() => localStorage.clear());

  it('shows the username and hides the admin preview for a customer', async () => {
    await TestBed.configureTestingModule({
      imports: [PortalLayout],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(PortalLayout);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('mandar');
    expect(fixture.nativeElement.textContent).not.toContain('Admin preview');
  });

  it('calls the logout endpoint before clearing the session', async () => {
    await TestBed.configureTestingModule({
      imports: [PortalLayout],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', component: PortalLayout }])
      ]
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(PortalLayout);
    fixture.componentInstance.signOut();

    const request = http.expectOne('http://localhost:8080/core/auth/logout');
    expect(request.request.body).toEqual({ refreshToken: 'refresh-token' });
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-token');

    request.flush({ message: 'User logged out successfully', isSuccess: true });

    expect(localStorage.getItem('ambre-auth-session')).toBeNull();
    expect(fixture.componentInstance.signingOut).toBe(false);
  });
});
