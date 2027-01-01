import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommerceApiService, Order } from '../services/commerce-api.service';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './orders.html',
  styleUrl: './orders.css'
})
export class Orders implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly commerceApi = inject(CommerceApiService);
  readonly isAdmin = this.route.snapshot.data['mode'] === 'admin';

  readonly displayedOrders = signal<Order[]>([]);
  readonly selectedOrder = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');

  ngOnInit(): void {
    this.commerceApi.getOrders().subscribe({
      next: orders => {
        this.displayedOrders.set(orders);
        this.loading.set(false);
      },
      error: error => {
        this.loadError.set(
          error.error?.message || 'Could not load orders. Please try again.'
        );
        this.loading.set(false);
      }
    });
  }

  showDetails(order: Order): void {
    this.selectedOrder.set(order);
  }
}
