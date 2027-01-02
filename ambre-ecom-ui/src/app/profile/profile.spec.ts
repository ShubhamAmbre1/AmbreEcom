import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Profile } from './profile';

describe('Profile', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.setItem('ambre-auth-session', JSON.stringify({
      accessToken: 'test-access-token',
      refreshToken: 'test-refresh-token',
      username: 'test-user',
      role: 'ROLE_USER'
    }));

    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('loads profile details and updates profile fields through the API', () => {
    const fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();

    const profileRequest = http.expectOne('http://localhost:8080/core/profile/details');
    expect(profileRequest.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    profileRequest.flush({
      fullName: 'Taylor Customer',
      email: 'taylor@example.com',
      phoneNumber: '+91 98765 43210',
      address: 'Bengaluru',
      orderCount: 4,
      wishListCount: 2
    });
    http.expectOne('http://localhost:8080/core/wishlist').flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Taylor Customer');
    expect(fixture.nativeElement.textContent).toContain('4');

    fixture.componentInstance.updateProfileField('fullName', 'Taylor Updated');
    fixture.componentInstance.saveProfile();

    const updateRequest = http.expectOne(request =>
      request.url === 'http://localhost:8080/core/profile/update'
    );
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    expect(updateRequest.request.params.get('fullName')).toBe('Taylor Updated');
    expect(updateRequest.request.params.get('email')).toBe('taylor@example.com');
    expect(updateRequest.request.params.get('phoneNumber')).toBe('+91 98765 43210');
    expect(updateRequest.request.params.get('address')).toBe('Bengaluru');
    updateRequest.flush('Profile updated successfully.');

    expect(fixture.componentInstance.saved()).toBe(true);
  });

  it('shows an error instead of remaining in the loading state without a saved session', () => {
    localStorage.clear();

    const fixture = TestBed.createComponent(Profile);
    fixture.detectChanges();

    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain(
      'Could not load your profile. Please try again.'
    );
    http.expectNone('http://localhost:8080/core/profile/details');
    http.expectNone('http://localhost:8080/core/wishlist');
  });
});
