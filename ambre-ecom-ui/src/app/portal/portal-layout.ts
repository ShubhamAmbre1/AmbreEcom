import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-portal-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './portal-layout.html',
  styleUrl: './portal-layout.css'
})
export class PortalLayout {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  readonly isAdmin = this.route.snapshot.data['mode'] === 'admin';
  readonly username = this.authService.getUsername() ?? 'User';
  signingOut = false;
  logoutError = '';

  signOut(): void {
    this.signingOut = true;
    this.logoutError = '';
    this.authService.logout().subscribe({
      next: response => {
        this.signingOut = false;
        if (response.isSuccess) {
          this.router.navigate(['/login']);
        } else {
          this.logoutError = response.message || 'Unable to log out. Please try again.';
        }
      },
      error: error => {
        this.signingOut = false;
        this.logoutError =
          error.error?.message || 'Unable to log out. Please try again.';
      }
    });
  }
}
