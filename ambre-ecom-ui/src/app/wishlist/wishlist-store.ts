import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class WishlistStore {
  readonly productIds = signal<Set<number>>(new Set());

  toggle(productId: number): void {
    this.productIds.update(current => {
      const updated = new Set(current);
      if (updated.has(productId)) {
        updated.delete(productId);
      } else {
        updated.add(productId);
      }
      return updated;
    });
  }
}
