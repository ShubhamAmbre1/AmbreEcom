import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { environment } from '../../environment';
import { AuthService } from './auth.service';
import { ProductApiService } from '../products/product-api.service';

interface CartLineResponse {
  productId: number;
  productName: string;
  imageUrl: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

interface CartResponse {
  items: CartLineResponse[];
  totalPrice: number;
}

export interface CartLine {
  productId: number;
  productName: string;
  image: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface CartSnapshot {
  items: CartLine[];
  totalPrice: number;
}

interface OrderItemResponse {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
}

interface OrderResponse {
  orderId: string;
  customerName: string;
  orderItems: OrderItemResponse[];
  totalAmount: number;
  status: string;
}

export interface CheckoutResponse {
  orderId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

export interface VerifyPaymentRequest {
  razorpayPaymentId: string;
  razorpayOrderId: string;
  razorpaySignature: string;
}

export interface RazorpayPaymentResult {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailure {
  error?: {
    description?: string;
  };
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (payment: RazorpayPaymentResult) => void;
  modal: {
    ondismiss: () => void;
  };
}

interface RazorpayInstance {
  open(): void;
  on(event: 'payment.failed', callback: (failure: RazorpayFailure) => void): void;
}

interface RazorpayConstructor {
  new(options: RazorpayOptions): RazorpayInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

export interface Order {
  id: string;
  customer: string;
  items: string;
  total: number;
  status: string;
}

@Injectable({ providedIn: 'root' })
export class CommerceApiService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly productApi = inject(ProductApiService);
  private readonly apiUrl = environment.apiUrl;

  getCart(): Observable<CartSnapshot> {
    return this.http.get<CartResponse>(
      `${this.apiUrl}/core/cart/getCart`,
      { headers: this.authorizationHeaders() }
    ).pipe(map(cart => this.toCartSnapshot(cart)));
  }

  addCartItem(productId: number, quantity: number): Observable<CartSnapshot> {
    return this.http.post<CartResponse>(
      `${this.apiUrl}/core/cart/addCart`,
      { productId, quantity },
      { headers: this.authorizationHeaders() }
    ).pipe(map(cart => this.toCartSnapshot(cart)));
  }

  updateCartQuantity(productId: number, quantity: number): Observable<CartSnapshot> {
    return this.http.put<CartResponse>(
      `${this.apiUrl}/core/cart/updateQuantity/${productId}`,
      { quantity },
      { headers: this.authorizationHeaders() }
    ).pipe(map(cart => this.toCartSnapshot(cart)));
  }

  removeCartItem(productId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/core/cart/removeItem/${productId}`,
      { headers: this.authorizationHeaders() }
    );
  }

  placeOrder(): Observable<CheckoutResponse> {
    return this.http.post<CheckoutResponse>(
      `${this.apiUrl}/core/orders/placeOrder`,
      null,
      { headers: this.authorizationHeaders() }
    );
  }

  verifyPayment(request: VerifyPaymentRequest): Observable<Order> {
    return this.http.put<OrderResponse>(
      `${this.apiUrl}/core/orders/verifyPayment`,
      request,
      { headers: this.authorizationHeaders() }
    ).pipe(map(order => this.toOrder(order)));
  }

  openRazorpayCheckout(
    checkout: CheckoutResponse,
    onPayment: (payment: RazorpayPaymentResult) => void,
    onDismiss: () => void,
    onFailure: (message: string) => void
  ): Promise<void> {
    return this.loadRazorpay().then(Razorpay => {
      const razorpay = new Razorpay({
        key: checkout.keyId,
        amount: checkout.amount,
        currency: checkout.currency,
        name: 'Ambre Ecom',
        description: `Payment for order ${checkout.orderId}`,
        order_id: checkout.razorpayOrderId,
        handler: onPayment,
        modal: { ondismiss: onDismiss }
      });
      razorpay.on('payment.failed', failure => {
        onFailure(failure.error?.description || 'Payment failed. Please try again.');
      });
      razorpay.open();
    });
  }

  getOrders(): Observable<Order[]> {
    return this.http.get<OrderResponse[]>(
      `${this.apiUrl}/core/orders/getOrders`,
      { headers: this.authorizationHeaders() }
    ).pipe(map(orders => orders.map(order => this.toOrder(order))));
  }

  private authorizationHeaders(): { Authorization: string } {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      throw new Error('No active auth session');
    }
    return { Authorization: `Bearer ${accessToken}` };
  }

  private loadRazorpay(): Promise<RazorpayConstructor> {
    if (window.Razorpay) {
      return Promise.resolve(window.Razorpay);
    }

    return new Promise((resolve, reject) => {
      let script = document.querySelector<HTMLScriptElement>(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );

      if (!script) {
        script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.head.appendChild(script);
      }

      script.addEventListener('load', () => {
        if (window.Razorpay) {
          resolve(window.Razorpay);
        } else {
          reject(new Error('Razorpay Checkout failed to initialize.'));
        }
      }, { once: true });
      script.addEventListener('error', () => {
        reject(new Error('Could not load Razorpay Checkout. Please try again.'));
      }, { once: true });
    });
  }

  private toCartSnapshot(cart: CartResponse): CartSnapshot {
    return {
      items: cart.items.map(item => ({
        productId: item.productId,
        productName: item.productName,
        image: this.productApi.resolveImageUrl(item.imageUrl),
        price: item.price,
        quantity: item.quantity,
        lineTotal: item.lineTotal
      })),
      totalPrice: cart.totalPrice
    };
  }

  private toOrder(order: OrderResponse): Order {
    return {
      id: order.orderId,
      customer: order.customerName,
      items: order.orderItems
        .map(item => `${item.productName} × ${item.quantity}`)
        .join(', '),
      total: order.totalAmount,
      status: order.status.charAt(0).toUpperCase() + order.status.slice(1).toLowerCase()
    };
  }
}
