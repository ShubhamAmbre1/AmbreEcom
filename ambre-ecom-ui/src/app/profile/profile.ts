import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { WishlistStore } from '../wishlist/wishlist-store';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile {
  private readonly wishlist = inject(WishlistStore);

  profile = {
    name: 'Shubham Kumar',
    email: 'shubham@example.com',
    phone: '+91 98765 43210',
    address: 'Bengaluru, Karnataka'
  };
  saved = false;

  get initials(): string {
    return this.profile.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('');
  }

  get savedProductCount(): number {
    return this.wishlist.productIds().size;
  }

  saveProfile(): void {
    this.saved = true;
  }
}
