import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Wishlist } from './wishlist';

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

  it('loads saved products from the wishlist API and removes them from the server', async () => {
    await TestBed.configureTestingModule({
      imports: [Wishlist],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);

    const fixture = TestBed.createComponent(Wishlist);
    fixture.detectChanges();

    http.expectOne('http://localhost:8080/core/products/getProducts').flush([{
      productId: 1,
      productName: 'Wireless Headphones',
      category: 'Electronics',
      price: 2499,
      quantity: 18,
      description: 'Comfortable wireless headphones.',
      imageUrl: '/images/headphones.jpg'
    }]);
    const wishlistRequest = http.expectOne('http://localhost:8080/core/wishlist');
    expect(wishlistRequest.request.method).toBe('GET');
    expect(wishlistRequest.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    wishlistRequest.flush([{
      productId: 1,
      productName: 'Wireless Headphones',
      category: 'Electronics',
      price: 2499,
      imageUrl: '/images/headphones.jpg'
    }]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Wireless Headphones');
    fixture.componentInstance.remove(1);
    const removeRequest = http.expectOne(request =>
      request.url === 'http://localhost:8080/core/wishlist' &&
      request.params.get('productId') === '1'
    );
    expect(removeRequest.request.method).toBe('DELETE');
    removeRequest.flush('Product removed from wishlist successfully.');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Your wishlist is empty');
  });
});
