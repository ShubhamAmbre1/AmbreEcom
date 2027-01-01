import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Orders } from './orders';

describe('Orders', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.setItem('ambre-auth-session', JSON.stringify({
      accessToken: 'test-access-token',
      refreshToken: 'test-refresh-token',
      username: 'test-user',
      role: 'ROLE_USER'
    }));

    await TestBed.configureTestingModule({
      imports: [Orders],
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

  it('loads order history from the API', async () => {
    const fixture = TestBed.createComponent(Orders);
    fixture.detectChanges();

    const request = http.expectOne('http://localhost:8080/core/orders/getOrders');
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    request.flush([{
      orderId: 'ORD-10',
      customerName: 'Test User',
      orderItems: [{
        productId: 1,
        productName: 'Wireless Headphones',
        quantity: 2,
        unitPrice: 2499
      }],
      totalAmount: 4998,
      status: 'CONFIRMED'
    }]);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('ORD-10');
    expect(fixture.nativeElement.textContent).toContain('Wireless Headphones × 2');
    expect(fixture.nativeElement.textContent).toContain('Confirmed');
  });
});
