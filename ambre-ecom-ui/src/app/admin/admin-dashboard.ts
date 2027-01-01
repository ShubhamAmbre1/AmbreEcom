import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css'
})
export class AdminDashboard {
  readonly recentOrders = [
    { id: 'ORD-1024', customer: 'Aarav Sharma', date: '11 Dec 2026', total: 7498, status: 'Confirmed' },
    { id: 'ORD-1023', customer: 'Maya Patel', date: '10 Dec 2026', total: 3299, status: 'Processing' },
    { id: 'ORD-1022', customer: 'Kabir Mehta', date: '09 Dec 2026', total: 1899, status: 'Delivered' }
  ];

  readonly monthlySales = [
    { month: 'July', orders: 10, sales: 28600 },
    { month: 'August', orders: 12, sales: 34800 },
    { month: 'September', orders: 11, sales: 31200 },
    { month: 'October', orders: 14, sales: 42700 },
    { month: 'November', orders: 18, sales: 56300 },
    { month: 'December', orders: 21, sales: 68100 }
  ];

  readonly topMonthlySales = Math.max(...this.monthlySales.map(month => month.sales));

  salesProgress(sales: number): number {
    return Math.round((sales / this.topMonthlySales) * 100);
  }
}
