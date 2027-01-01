import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AdminDashboard } from './admin-dashboard';

describe('AdminDashboard', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.setItem('ambre-auth-session', JSON.stringify({
      accessToken: 'admin-access-token',
      refreshToken: 'admin-refresh-token',
      username: 'admin',
      role: 'ROLE_ADMIN'
    }));

    await TestBed.configureTestingModule({
      imports: [AdminDashboard],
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

  it('loads and renders dashboard data from the admin API', () => {
    const fixture = TestBed.createComponent(AdminDashboard);
    fixture.detectChanges();

    const request = http.expectOne('http://localhost:8080/core/admin/dashboard');
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer admin-access-token');
    request.flush({
      totalSales: 42000,
      totalOrders: 12,
      pendingOrders: 3,
      lowStockProducts: 2,
      monthlySales: [
        { month: 'November', ordersCount: 4, revenue: 12000 },
        { month: 'December', ordersCount: 8, revenue: 30000 }
      ],
      recentOrders: [{
        orderId: 'ORD-15',
        customerName: 'Taylor Customer',
        orderItems: [
          { productId: 3, productName: 'Desk Lamp', quantity: 2 },
          { productId: 4, productName: 'Everyday Watch', quantity: 1 }
        ],
        totalAmount: 7997,
        status: 'PENDING_PAYMENT'
      }]
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('₹42,000');
    expect(text).toContain('12');
    expect(text).toContain('3');
    expect(text).toContain('2');
    expect(text).toContain('November');
    expect(text).toContain('₹30,000');
    expect(text).toContain('ORD-15');
    expect(text).toContain('Taylor Customer');
    expect(text).toContain('Desk Lamp × 2, Everyday Watch × 1');
    expect(text).toContain('Pending Payment');
  });

  it('handles empty monthly and recent order lists', () => {
    const fixture = TestBed.createComponent(AdminDashboard);
    fixture.detectChanges();

    http.expectOne('http://localhost:8080/core/admin/dashboard').flush({
      totalSales: 0,
      totalOrders: 0,
      pendingOrders: 0,
      lowStockProducts: 0,
      monthlySales: null,
      recentOrders: null
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No monthly sales data available.');
    expect(fixture.nativeElement.textContent).toContain('No recent orders available.');
    expect(fixture.componentInstance.salesProgress(0)).toBe(0);
  });
});
