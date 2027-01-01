import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Inventory } from '../admin/inventory/inventory';
import { ProductCatalogStore } from './product-catalog-store';
import { Products } from './products';
import {
  CommerceApiService,
  RazorpayPaymentResult
} from '../services/commerce-api.service';

describe('Products', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.setItem('ambre-auth-session', JSON.stringify({
      accessToken: 'test-access-token',
      refreshToken: 'test-refresh-token',
      username: 'test-user',
      role: 'ROLE_USER'
    }));

    await TestBed.configureTestingModule({
      imports: [Products, Inventory],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);

    TestBed.inject(ProductCatalogStore).load();
    const request = http.expectOne('http://localhost:8080/core/products/getProducts');
    request.flush([
      {
        productId: 1,
        productName: 'Wireless Headphones',
        category: 'Electronics',
        price: 2499,
        quantity: 18,
        description: 'Comfortable wireless headphones with clear sound and an easy all-day fit.',
        imageUrl: '/images/headphones.jpg'
      },
      {
        productId: 2,
        productName: 'Running Shoes',
        category: 'Fashion',
        price: 3299,
        quantity: 3,
        description: 'Lightweight running shoes with a comfortable cushioned sole.',
        imageUrl: '/images/shoes.jpg'
      }
    ]);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('adds a product to the server cart, closes its details, and opens the cart', async () => {
    const fixture = TestBed.createComponent(Products);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    http.expectOne('http://localhost:8080/core/cart/getCart').flush({
      items: [],
      totalPrice: 0
    });
    http.expectOne('http://localhost:8080/core/wishlist').flush([]);
    const product = component.products[0];

    component.selectedProduct.set(product);
    fixture.detectChanges();
    component.addToCart(product);

    const request = http.expectOne('http://localhost:8080/core/cart/addCart');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    expect(request.request.body).toEqual({ productId: product.id, quantity: 1 });
    request.flush({
      items: [{
        productId: product.id,
        productName: product.name,
        imageUrl: '/images/headphones.jpg',
        price: product.price,
        quantity: 1,
        lineTotal: product.price
      }],
      totalPrice: product.price
    });
    await fixture.whenStable();

    expect(component.cartCount).toBe(1);
    expect(component.selectedProduct()).toBeNull();
    expect(component.cartOpen()).toBe(true);
    expect(component.cartTotal()).toBe(product.price);
    expect(fixture.nativeElement.querySelector('.product-modal')).toBeNull();
    expect(fixture.nativeElement.querySelector('.cart-drawer').classList).toContain('open');
  });

  it('loads the cart, updates quantities, removes items, and verifies payment before placing orders', async () => {
    const fixture = TestBed.createComponent(Products);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    let paymentHandler: ((payment: RazorpayPaymentResult) => void) | undefined;
    vi.spyOn(TestBed.inject(CommerceApiService), 'openRazorpayCheckout')
      .mockImplementation((checkout, onPayment) => {
        expect(checkout).toEqual({
          orderId: 'ORD-10',
          razorpayOrderId: 'razorpay-order-10',
          amount: 249900,
          currency: 'INR',
          keyId: 'razorpay-public-key'
        });
        paymentHandler = onPayment;
        return Promise.resolve();
      });

    http.expectOne('http://localhost:8080/core/cart/getCart').flush({
      items: [{
        productId: 1,
        productName: 'Wireless Headphones',
        imageUrl: '/images/headphones.jpg',
        price: 2499,
        quantity: 2,
        lineTotal: 4998
      }],
      totalPrice: 4998
    });
    http.expectOne('http://localhost:8080/core/wishlist').flush([]);

    component.changeQuantity(1, -1);
    const updateRequest = http.expectOne('http://localhost:8080/core/cart/updateQuantity/1');
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual({ quantity: 1 });
    updateRequest.flush({
      items: [{
        productId: 1,
        productName: 'Wireless Headphones',
        imageUrl: '/images/headphones.jpg',
        price: 2499,
        quantity: 1,
        lineTotal: 2499
      }],
      totalPrice: 2499
    });
    expect(component.cartCount).toBe(1);

    component.changeQuantity(1, -1);
    const removeRequest = http.expectOne('http://localhost:8080/core/cart/removeItem/1');
    expect(removeRequest.request.method).toBe('DELETE');
    removeRequest.flush(null);
    expect(component.cartItems()).toHaveLength(0);

    component.addToCart(component.products[0]);
    http.expectOne('http://localhost:8080/core/cart/addCart').flush({
      items: [{
        productId: 1,
        productName: 'Wireless Headphones',
        imageUrl: '/images/headphones.jpg',
        price: 2499,
        quantity: 1,
        lineTotal: 2499
      }],
      totalPrice: 2499
    });
    component.placeOrder();

    const orderRequest = http.expectOne('http://localhost:8080/core/orders/placeOrder');
    expect(orderRequest.request.method).toBe('POST');
    expect(orderRequest.request.body).toBeNull();
    orderRequest.flush({
      orderId: 'ORD-10',
      razorpayOrderId: 'razorpay-order-10',
      amount: 249900,
      currency: 'INR',
      keyId: 'razorpay-public-key'
    });
    await fixture.whenStable();
    expect(paymentHandler).toBeDefined();

    paymentHandler?.({
      razorpay_payment_id: 'payment-10',
      razorpay_order_id: 'razorpay-order-10',
      razorpay_signature: 'signature-10'
    });

    const verificationRequest = http.expectOne('http://localhost:8080/core/orders/verifyPayment');
    expect(verificationRequest.request.method).toBe('PUT');
    expect(verificationRequest.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    expect(verificationRequest.request.body).toEqual({
      razorpayPaymentId: 'payment-10',
      razorpayOrderId: 'razorpay-order-10',
      razorpaySignature: 'signature-10'
    });
    verificationRequest.flush({
      orderId: 'ORD-10',
      customerName: 'Test User',
      orderItems: [{
        productId: 1,
        productName: 'Wireless Headphones',
        quantity: 1,
        unitPrice: 2499
      }],
      totalAmount: 2499,
      status: 'CONFIRMED'
    });

    expect(component.cartItems()).toHaveLength(0);
    expect(component.orderSuccess()).toContain('ORD-10');
    expect(component.cartOpen()).toBe(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')?.textContent)
      .toContain('Order ORD-10 placed successfully.');
  });

  it('keeps the cart if the customer dismisses Razorpay checkout', async () => {
    const fixture = TestBed.createComponent(Products);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    let dismissHandler: (() => void) | undefined;
    vi.spyOn(TestBed.inject(CommerceApiService), 'openRazorpayCheckout')
      .mockImplementation((_checkout, _onPayment, onDismiss) => {
        dismissHandler = onDismiss;
        return Promise.resolve();
      });

    http.expectOne('http://localhost:8080/core/cart/getCart').flush({
      items: [{
        productId: 1,
        productName: 'Wireless Headphones',
        imageUrl: '/images/headphones.jpg',
        price: 2499,
        quantity: 1,
        lineTotal: 2499
      }],
      totalPrice: 2499
    });
    http.expectOne('http://localhost:8080/core/wishlist').flush([]);
    component.placeOrder();

    http.expectOne('http://localhost:8080/core/orders/placeOrder').flush({
      orderId: 'ORD-11',
      razorpayOrderId: 'razorpay-order-11',
      amount: 249900,
      currency: 'INR',
      keyId: 'razorpay-public-key'
    });
    await fixture.whenStable();
    dismissHandler?.();

    expect(component.cartItems()).toHaveLength(1);
    expect(component.cartBusy()).toBe(false);
    expect(component.orderSuccess()).toBe('');
  });

  it('persists wishlist add and remove actions through the API', async () => {
    const fixture = TestBed.createComponent(Products);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    http.expectOne('http://localhost:8080/core/cart/getCart').flush({
      items: [],
      totalPrice: 0
    });
    http.expectOne('http://localhost:8080/core/wishlist').flush([]);

    component.toggleSaved(1);
    const addRequest = http.expectOne(request =>
      request.url === 'http://localhost:8080/core/wishlist' &&
      request.params.get('productId') === '1'
    );
    expect(addRequest.request.method).toBe('POST');
    expect(addRequest.request.body).toBeNull();
    expect(addRequest.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    addRequest.flush('Product added to wishlist successfully.');
    expect(component.isSaved(1)).toBe(true);

    component.toggleSaved(1);
    const removeRequest = http.expectOne(request =>
      request.url === 'http://localhost:8080/core/wishlist' &&
      request.params.get('productId') === '1'
    );
    expect(removeRequest.request.method).toBe('DELETE');
    removeRequest.flush('Product removed from wishlist successfully.');
    expect(component.isSaved(1)).toBe(false);
  });

  it('filters the catalog by category and search text', () => {
    const component = TestBed.createComponent(Products).componentInstance;

    component.selectedCategory = 'Fashion';
    component.searchQuery = 'running';

    expect(component.visibleProducts.map(product => product.name)).toEqual(['Running Shoes']);
  });

  it('shows availability labels instead of exact stock quantities', () => {
    const fixture = TestBed.createComponent(Products);
    fixture.detectChanges();
    http.expectOne('http://localhost:8080/core/cart/getCart').flush({
      items: [],
      totalPrice: 0
    });
    http.expectOne('http://localhost:8080/core/wishlist').flush([]);
    const component = fixture.componentInstance;
    component.selectedProduct.set(component.products[0]);
    fixture.detectChanges();

    let stockNote = fixture.nativeElement.querySelector('.stock-note') as HTMLElement;
    expect(stockNote.textContent?.trim()).toBe('Available');
    expect(fixture.nativeElement.textContent).not.toContain('18 in stock');

    component.selectedProduct.set(component.products[1]);
    fixture.detectChanges();
    stockNote = fixture.nativeElement.querySelector('.stock-note') as HTMLElement;
    expect(stockNote.textContent?.trim()).toBe('Limited stock');

    component.selectedProduct.set({ ...component.products[1], stock: 0 });
    fixture.detectChanges();
    stockNote = fixture.nativeElement.querySelector('.stock-note') as HTMLElement;
    expect(stockNote.textContent?.trim()).toBe('Out of stock');
  });

  it('shows product descriptions in the catalog', () => {
    const fixture = TestBed.createComponent(Products);
    fixture.detectChanges();
    http.expectOne('http://localhost:8080/core/cart/getCart').flush({
      items: [],
      totalPrice: 0
    });
    http.expectOne('http://localhost:8080/core/wishlist').flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Comfortable wireless headphones with clear sound and an easy all-day fit.'
    );
  });

  it('reflects description edits made in admin inventory', () => {
    const inventory = TestBed.createComponent(Inventory).componentInstance;
    const product = inventory.products[0];
    const updatedDescription = 'Updated by the store administrator.';

    inventory.editProduct(product);
    inventory.form.description = updatedDescription;
    inventory.saveProduct();
    const request = http.expectOne('http://localhost:8080/core/products/updateProduct/1');
    expect(request.request.method).toBe('PUT');
    request.flush({
      productId: 1,
      productName: 'Wireless Headphones',
      category: 'Electronics',
      price: 2499,
      quantity: 18,
      description: updatedDescription,
      imageUrl: '/images/headphones.jpg'
    });

    const fixture = TestBed.createComponent(Products);
    fixture.detectChanges();
    http.expectOne('http://localhost:8080/core/cart/getCart').flush({
      items: [],
      totalPrice: 0
    });
    http.expectOne('http://localhost:8080/core/wishlist').flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(updatedDescription);
  });
});
