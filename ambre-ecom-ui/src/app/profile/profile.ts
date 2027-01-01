import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { WishlistStore } from '../wishlist/wishlist-store';
import { AccountApiService, ProfileDetails } from '../services/account-api.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  private readonly wishlist = inject(WishlistStore);
  private readonly accountApi = inject(AccountApiService);

  readonly profile = signal<ProfileDetails>({
    fullName: '',
    email: '',
    phoneNumber: '',
    address: '',
    orderCount: 0,
    wishListCount: 0
  });
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly error = signal('');
  readonly saveError = signal('');

  ngOnInit(): void {
    this.wishlist.load();
    this.accountApi.getProfile().subscribe({
      next: profile => {
        this.profile.set(profile);
        this.loading.set(false);
      },
      error: error => {
        this.error.set(error.error?.message || 'Could not load your profile. Please try again.');
        this.loading.set(false);
      }
    });
  }

  get initials(): string {
    return this.profile().fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('');
  }

  get savedProductCount(): number {
    return this.profile().wishListCount;
  }

  saveProfile(): void {
    if (this.saving()) {
      return;
    }

    const { fullName, email, phoneNumber, address } = this.profile();
    this.saving.set(true);
    this.saved.set(false);
    this.saveError.set('');
    this.accountApi.updateProfile({ fullName, email, phoneNumber, address }).subscribe({
      next: () => {
        this.saving.set(false);
        this.saved.set(true);
      },
      error: error => {
        this.saving.set(false);
        this.saveError.set(
          error.error?.message || 'Could not save your profile. Please try again.'
        );
      }
    });
  }

  updateProfileField(
    field: 'fullName' | 'email' | 'phoneNumber' | 'address',
    value: string
  ): void {
    this.profile.update(profile => ({ ...profile, [field]: value }));
    this.saved.set(false);
  }
}
