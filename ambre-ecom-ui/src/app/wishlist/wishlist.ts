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

  ngOnInit(): void {
    this.catalog.load();
  }

  remove(productId: number): void {
    this.wishlist.toggle(productId);
  }
}
