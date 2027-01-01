import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductCatalogStore } from '../products/product-catalog-store';
import { WishlistStore } from './wishlist-store';

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './wishlist.html',
  styleUrl: './wishlist.css'
})
export class Wishlist implements OnInit {
  private readonly catalog = inject(ProductCatalogStore);
  private readonly wishlist = inject(WishlistStore);
  readonly products = computed(() =>
    this.catalog.products().filter(product => this.wishlist.productIds().has(product.id))
  );

  get loading(): boolean {
    return this.wishlist.loading() || this.catalog.loading();
  }

  get error(): string {
    return this.wishlist.error() || this.catalog.loadError();
  }

  ngOnInit(): void {
    this.catalog.load();
    this.wishlist.load();
  }

  remove(productId: number): void {
    this.wishlist.toggle(productId);
  }

  wishlistPending(productId: number): boolean {
    return this.wishlist.isPending(productId);
  }

  retry(): void {
    this.catalog.load();
    this.wishlist.retryLoad();
  }
}
