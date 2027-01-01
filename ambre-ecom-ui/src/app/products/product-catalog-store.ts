import { Injectable, inject, signal } from '@angular/core';
import { Product } from './product-data';
import { ProductApiService } from './product-api.service';
import { finalize } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ProductCatalogStore {
  private readonly productApi = inject(ProductApiService);
  private loaded = false;
  readonly products = signal<Product[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal('');

  load(): void {
    if (this.loaded || this.loading()) {
      return;
    }

    this.loading.set(true);
    this.loadError.set('');
    this.productApi.getProducts().pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: products => {
        this.products.set(products);
        this.loaded = true;
      },
      error: error => {
        this.loadError.set(
          error.error?.message || 'Could not load products. Please try again.'
        );
      }
    });
  }

  add(product: Product): void {
    this.products.update(current => {
      const existingIndex = current.findIndex(item => item.id === product.id);
      if (existingIndex < 0) {
        return [...current, { ...product }];
      }
      return current.map(item => item.id === product.id ? { ...product } : item);
    });
    this.loaded = true;
  }

  update(product: Product): void {
    this.products.update(current =>
      current.map(item => item.id === product.id ? { ...product } : item)
    );
  }

  remove(productId: number): void {
    this.products.update(current => current.filter(item => item.id !== productId));
  }
}
