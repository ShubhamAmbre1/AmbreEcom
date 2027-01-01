import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Wishlist } from './wishlist';
import { WishlistStore } from './wishlist-store';

describe('Wishlist', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('ambre-auth-session', JSON.stringify({
      accessToken: 'test-access-token',
      refreshToken: 'test-refresh-token',
      username: 'test-user',
      role: 'ROLE_USER'
    }));
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('shows products saved from the catalog', async () => {
    await TestBed.configureTestingModule({
      imports: [Wishlist],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    const store = TestBed.inject(WishlistStore);
    store.toggle(1);

    const fixture = TestBed.createComponent(Wishlist);
    fixture.detectChanges();

    const request = http.expectOne('http://localhost:8080/core/products/getProducts');
    request.flush([{
      productId: 1,
      productName: 'Wireless Headphones',
      category: 'Electronics',
      price: 2499,
      quantity: 18,
      description: 'Comfortable wireless headphones.',
      imageUrl: '/images/headphones.jpg'
    }]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Wireless Headphones');
  });
});
