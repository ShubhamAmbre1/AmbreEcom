import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environment';
import { AuthService } from './auth.service';

export interface ProfileDetails {
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  orderCount: number;
  wishListCount: number;
}

export interface WishlistEntry {
  productId: number;
  productName: string;
  category: string;
  price: number;
  imageUrl: string;
}

@Injectable({ providedIn: 'root' })
export class AccountApiService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = environment.apiUrl;

  getProfile(): Observable<ProfileDetails> {
    return this.http.get<ProfileDetails>(
      `${this.apiUrl}/core/profile/details`,
      { headers: this.authorizationHeaders() }
    );
  }

  updateProfile(profile: Pick<ProfileDetails, 'fullName' | 'email' | 'phoneNumber' | 'address'>): Observable<string> {
    const params = new HttpParams()
      .set('fullName', profile.fullName)
      .set('email', profile.email)
      .set('phoneNumber', profile.phoneNumber)
      .set('address', profile.address);
    return this.http.put(
      `${this.apiUrl}/core/profile/update`,
      null,
      { headers: this.authorizationHeaders(), params, responseType: 'text' }
    );
  }

  getWishlist(): Observable<WishlistEntry[]> {
    return this.http.get<WishlistEntry[]>(
      `${this.apiUrl}/core/wishlist`,
      { headers: this.authorizationHeaders() }
    );
  }

  addToWishlist(productId: number): Observable<string> {
    const params = new HttpParams().set('productId', productId);
    return this.http.post(
      `${this.apiUrl}/core/wishlist`,
      null,
      { headers: this.authorizationHeaders(), params, responseType: 'text' }
    );
  }

  removeFromWishlist(productId: number): Observable<string> {
    const params = new HttpParams().set('productId', productId);
    return this.http.delete(
      `${this.apiUrl}/core/wishlist`,
      { headers: this.authorizationHeaders(), params, responseType: 'text' }
    );
  }

  private authorizationHeaders(): { Authorization: string } {
    const accessToken = this.authService.getAccessToken();
    if (!accessToken) {
      throw new Error('No active auth session');
    }
    return { Authorization: `Bearer ${accessToken}` };
  }
}
