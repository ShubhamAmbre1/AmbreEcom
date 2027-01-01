import { Injectable, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { AccountApiService } from '../services/account-api.service';

@Injectable({ providedIn: 'root' })
export class WishlistStore {
  private readonly accountApi = inject(AccountApiService);
  private loaded = false;
  readonly productIds = signal<Set<number>>(new Set());
  readonly loading = signal(false);
  readonly error = signal('');
  readonly pendingProductIds = signal<Set<number>>(new Set());

  load(): void {
    if (this.loaded || this.loading()) {
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.accountApi.getWishlist().pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: entries => {
        this.productIds.set(new Set(entries.map(entry => entry.productId)));
        this.loaded = true;
      },
      error: error => {
        this.error.set(
          error.error?.message || 'Could not load your wishlist. Please try again.'
        );
      }
    });
  }

  retryLoad(): void {
    this.error.set('');
    this.load();
  }

  toggle(productId: number): void {
    if (this.loading() || this.pendingProductIds().has(productId)) {
      return;
    }

    const isSaved = this.productIds().has(productId);
    this.pendingProductIds.update(current => new Set(current).add(productId));
    this.error.set('');
    const request = isSaved
      ? this.accountApi.removeFromWishlist(productId)
      : this.accountApi.addToWishlist(productId);
    request.pipe(
      finalize(() => this.pendingProductIds.update(current => {
        const updated = new Set(current);
        updated.delete(productId);
        return updated;
      }))
    ).subscribe({
      next: () => {
        this.productIds.update(current => {
          const updated = new Set(current);
          if (isSaved) {
            updated.delete(productId);
          } else {
            updated.add(productId);
          }
          return updated;
        });
      },
      error: error => {
        this.error.set(
          error.error?.message || 'Could not update your wishlist. Please try again.'
        );
      }
    });
  }

  isPending(productId: number): boolean {
    return this.pendingProductIds().has(productId);
  }

  clearError(): void {
    this.error.set('');
  }
}
