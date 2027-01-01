import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { Product } from './product-data';
import { AuthService } from '../services/auth.service';
import { environment } from '../../environment';

export interface ProductRequest {
  productName: string;
  category: string;
  price: number;
  quantity: number;
  description: string;
}

export interface CreatedProductResponse {
  productId: number;
  productName: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  inventory: {
    inventoryId: number;
    quantity: number;
  };
}

export interface ProductResponse {
  productId: number;
  productName: string;
  category: string;
  price: number;
  quantity: number;
  description: string;
  imageUrl: string;
}

export interface DeleteProductResponse {
  message: string;
  isSuccess: boolean;
}

@Injectable({ providedIn: 'root' })
export class ProductApiService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = environment.apiUrl;

  getProducts(): Observable<Product[]> {
    const headers = this.authorizationHeaders();
    if (!headers) {
      return throwError(() => new Error('No active auth session'));
    }
    return this.http.get<ProductResponse[]>(
      `${this.apiUrl}/core/products/getProducts`,
      { headers }
    ).pipe(map(products => products.map(product => this.toProduct(product))));
  }

  addProduct(
    product: ProductRequest,
    image: File
  ): Observable<Product> {
    const headers = this.authorizationHeaders();
    if (!headers) {
      return throwError(() => new Error('No active auth session'));
    }

    const formData = new FormData();
    formData.append(
      'product',
      new Blob([JSON.stringify(product)], { type: 'application/json' })
    );
    formData.append('image', image);

    return this.http.post<CreatedProductResponse>(
      `${this.apiUrl}/core/products/addProduct`,
      formData,
      { headers }
    ).pipe(map(product => ({
      id: product.productId,
      name: product.productName,
      category: product.category,
      sku: '',
      price: product.price,
      stock: product.inventory.quantity,
      description: product.description,
      image: this.resolveImageUrl(product.imageUrl),
      rating: 0,
      reviews: 0
    })));
  }

  updateProduct(
    productId: number,
    product: ProductRequest
  ): Observable<Product> {
    const headers = this.authorizationHeaders();
    if (!headers) {
      return throwError(() => new Error('No active auth session'));
    }

    return this.http.put<ProductResponse>(
      `${this.apiUrl}/core/products/updateProduct/${productId}`,
      product,
      { headers }
    ).pipe(map(response => this.toProduct(response)));
  }

  deleteProduct(productId: number): Observable<DeleteProductResponse> {
    const headers = this.authorizationHeaders();
    if (!headers) {
      return throwError(() => new Error('No active auth session'));
    }

    return this.http.delete<DeleteProductResponse>(
      `${this.apiUrl}/core/products/deleteProduct/${productId}`,
      { headers }
    );
  }

  private authorizationHeaders(): { Authorization: string } | null {
    const accessToken = this.authService.getAccessToken();
    return accessToken ? { Authorization: `Bearer ${accessToken}` } : null;
  }

  private toProduct(product: ProductResponse): Product {
    return {
      id: product.productId,
      name: product.productName,
      category: product.category,
      sku: '',
      price: product.price,
      stock: product.quantity,
      description: product.description,
      image: this.resolveImageUrl(product.imageUrl),
      rating: 0,
      reviews: 0
    };
  }

  resolveImageUrl(imageUrl: string): string {
    if (/^https?:\/\//i.test(imageUrl)) {
      return imageUrl;
    }
    return `${this.apiUrl}/core${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
  }
}
