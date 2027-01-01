import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Product } from './product-data';
import { ProductCatalogStore } from './product-catalog-store';
import { WishlistStore } from '../wishlist/wishlist-store';
import {
  CartLine,
  CommerceApiService,
  RazorpayPaymentResult
} from '../services/commerce-api.service';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products.html',
  styleUrl: './products.css'
})
export class Products implements OnInit {
  private readonly catalog = inject(ProductCatalogStore);
  private readonly wishlist = inject(WishlistStore);
  private readonly commerceApi = inject(CommerceApiService);

  readonly categories = ['All', 'Electronics', 'Fashion', 'Home & Living', 'Accessories'];

  searchQuery = '';
  selectedCategory = 'All';
  sortBy = 'featured';
  readonly cartItems = signal<CartLine[]>([]);
  readonly cartOpen = signal(false);
  readonly cartLoading = signal(false);
  readonly cartBusy = signal(false);
  readonly cartError = signal('');
  readonly checkoutError = signal('');
  readonly orderSuccess = signal('');
  readonly cartTotal = signal(0);
  readonly selectedProduct = signal<Product | null>(null);

  get products(): Product[] {
    return this.catalog.products();
  }

  get loadingProducts(): boolean {
    return this.catalog.loading();
  }

  get loadError(): string {
    return this.catalog.loadError();
  }

  ngOnInit(): void {
    this.catalog.load();
    this.loadCart();
    this.wishlist.load();
  }

  get visibleProducts(): Product[] {
    const query = this.searchQuery.trim().toLowerCase();
    const filtered = this.products.filter(product => {
      const matchesCategory =
        this.selectedCategory === 'All' || product.category === this.selectedCategory;
      const matchesSearch =
        !query || `${product.name} ${product.category}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });

    if (this.sortBy === 'price-low') {
      return filtered.sort((a, b) => a.price - b.price);
    }
    if (this.sortBy === 'price-high') {
      return filtered.sort((a, b) => b.price - a.price);
    }
    return filtered;
  }

  get cartCount(): number {
    return this.cartItems().reduce((count, item) => count + item.quantity, 0);
  }

  get savedCount(): number {
    return this.wishlist.productIds().size;
  }

  addToCart(product: Product): void {
    if (product.stock === 0 || this.cartBusy()) {
      return;
    }

    this.cartBusy.set(true);
    this.cartError.set('');
    this.commerceApi.addCartItem(product.id, 1).subscribe({
      next: cart => {
        this.setCart(cart);
        this.cartBusy.set(false);
        this.selectedProduct.set(null);
        this.cartOpen.set(true);
      },
      error: error => this.showCartError(error)
    });
  }

  changeQuantity(productId: number, change: number): void {
    const item = this.cartItems().find(cartItem => cartItem.productId === productId);
    if (!item || this.cartBusy()) {
      return;
    }

    const quantity = item.quantity + change;
    this.checkoutError.set('');
    this.cartBusy.set(true);
    this.cartError.set('');
    if (quantity === 0) {
      this.commerceApi.removeCartItem(productId).subscribe({
        next: () => {
          const items = this.cartItems().filter(cartItem => cartItem.productId !== productId);
          this.cartItems.set(items);
          this.cartTotal.set(items.reduce((total, cartItem) => total + cartItem.lineTotal, 0));
          this.cartBusy.set(false);
        },
        error: error => this.showCartError(error)
      });
      return;
    }

    this.commerceApi.updateCartQuantity(productId, quantity).subscribe({
      next: cart => {
        this.setCart(cart);
        this.cartBusy.set(false);
      },
      error: error => this.showCartError(error)
    });
  }

  placeOrder(): void {
    if (!this.cartItems().length || this.cartBusy()) {
      return;
    }

    this.checkoutError.set('');
    this.orderSuccess.set('');
    this.cartBusy.set(true);
    this.commerceApi.placeOrder().subscribe({
      next: checkout => {
        this.commerceApi.openRazorpayCheckout(
          checkout,
          payment => this.verifyPayment(payment),
          () => this.cartBusy.set(false),
          message => {
            this.cartBusy.set(false);
            this.checkoutError.set(message);
          }
        ).catch(error => {
          this.cartBusy.set(false);
          this.checkoutError.set(
            error instanceof Error
              ? error.message
              : 'Could not open Razorpay Checkout. Please try again.'
          );
        });
      },
      error: error => {
        this.cartBusy.set(false);
        this.checkoutError.set(
          error.error?.message || 'Could not place your order. Please try again.'
        );
      }
    });
  }

  toggleSaved(productId: number): void {
    this.wishlist.toggle(productId);
  }

  isSaved(productId: number): boolean {
    return this.wishlist.productIds().has(productId);
  }

  isWishlistPending(productId: number): boolean {
    return this.wishlist.isPending(productId) || this.wishlist.loading();
  }

  get wishlistError(): string {
    return this.wishlist.error();
  }

  stockStatus(product: Product): 'available' | 'limited' | 'out-of-stock' {
    if (product.stock === 0) {
      return 'out-of-stock';
    }
    return product.stock < 5 ? 'limited' : 'available';
  }

  dismissOrderConfirmation(): void {
    this.orderSuccess.set('');
  }

  private verifyPayment(payment: RazorpayPaymentResult): void {
    this.commerceApi.verifyPayment({
      razorpayPaymentId: payment.razorpay_payment_id,
      razorpayOrderId: payment.razorpay_order_id,
      razorpaySignature: payment.razorpay_signature
    }).subscribe({
      next: order => {
        this.cartItems.set([]);
        this.cartTotal.set(0);
        this.orderSuccess.set(`Order ${order.id} placed successfully.`);
        this.cartBusy.set(false);
        this.cartOpen.set(false);
      },
      error: error => {
        this.cartBusy.set(false);
        this.checkoutError.set(
          error.error?.message ||
          'Payment was received, but order confirmation failed. Please contact support.'
        );
      }
    });
  }

  private loadCart(): void {
    this.cartLoading.set(true);
    this.cartError.set('');
    this.commerceApi.getCart().subscribe({
      next: cart => {
        this.setCart(cart);
        this.cartLoading.set(false);
      },
      error: error => {
        this.cartLoading.set(false);
        this.showCartError(error);
      }
    });
  }

  private setCart(cart: { items: CartLine[]; totalPrice: number }): void {
    this.cartItems.set(cart.items);
    this.cartTotal.set(cart.totalPrice);
    this.cartError.set('');
  }

  private showCartError(error: { error?: { message?: string } }): void {
    this.cartBusy.set(false);
    this.cartError.set(error.error?.message || 'Could not update your cart. Please try again.');
  }
}
