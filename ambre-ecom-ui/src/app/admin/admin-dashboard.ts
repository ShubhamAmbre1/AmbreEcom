import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../environment';
import { AuthService } from '../services/auth.service';

interface MonthlySalesResponse {
  month: string;
  ordersCount: number;
  revenue: number;
}

interface RecentOrderResponse {
  orderId: string;
  customerName: string;
  orderItems: { productName: string; quantity: number }[];
  totalAmount: number;
  status: string;
}

interface AdminDashboardResponse {
  totalSales: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockProducts: number;
  monthlySales: MonthlySalesResponse[] | null;
  recentOrders: RecentOrderResponse[] | null;
}

interface MonthlySales {
  month: string;
  orders: number;
  sales: number;
}

interface RecentOrder {
  id: string;
  customer: string;
  items: string;
  total: number;
  status: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css'
})
export class AdminDashboard implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = environment.apiUrl;

  readonly totalSales = signal(0);
  readonly totalOrders = signal(0);
  readonly pendingOrders = signal(0);
  readonly lowStockProducts = signal(0);
  readonly monthlySales = signal<MonthlySales[]>([]);
  readonly recentOrders = signal<RecentOrder[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly topMonthlySales = signal(0);

  ngOnInit(): void {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      this.loading.set(false);
      this.loadError.set('Your session has expired. Please sign in again.');
      return;
    }

    this.http.get<AdminDashboardResponse>(
      `${this.apiUrl}/core/admin/dashboard`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    ).subscribe({
      next: dashboard => {
        const monthlySales = (dashboard.monthlySales ?? []).map(month => ({
          month: month.month,
          orders: month.ordersCount,
          sales: month.revenue
        }));
        this.totalSales.set(dashboard.totalSales);
        this.totalOrders.set(dashboard.totalOrders);
        this.pendingOrders.set(dashboard.pendingOrders);
        this.lowStockProducts.set(dashboard.lowStockProducts);
        this.monthlySales.set(monthlySales);
        this.recentOrders.set((dashboard.recentOrders ?? []).map(order => ({
          id: order.orderId,
          customer: order.customerName,
          items: order.orderItems
            .map(item => `${item.productName} × ${item.quantity}`)
            .join(', '),
          total: order.totalAmount,
          status: this.formatStatus(order.status)
        })));
        this.topMonthlySales.set(
          Math.max(0, ...monthlySales.map(month => month.sales))
        );
        this.loading.set(false);
      },
      error: error => {
        this.loadError.set(
          error.error?.message || 'Could not load dashboard data. Please try again.'
        );
        this.loading.set(false);
      }
    });
  }

  salesProgress(sales: number): number {
    return this.topMonthlySales() > 0
      ? Math.round((sales / this.topMonthlySales()) * 100)
      : 0;
  }

  private formatStatus(status: string): string {
    return status.toLowerCase().replace(/(^|_|\s)\w/g, character => character.toUpperCase()).replace(/_/g, ' ');
  }
}
