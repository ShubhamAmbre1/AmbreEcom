import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {

  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  loading = signal(false);
  errorMessage = '';
  showPassword = false;

  loginForm = this.fb.nonNullable.group({
    username: ['', [
    Validators.required,
    Validators.minLength(3),
    Validators.maxLength(30),
    Validators.pattern(/^[a-zA-Z0-9_.]+$/)   // letters, digits, underscore, dot
  ]],
    password: ['', Validators.required]
  });

  onSubmit(): void {

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage = '';

    this.authService.login(this.loginForm.getRawValue())
    .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          if (!res?.accessToken || !res.refreshToken || !res.username || !res.role) {
            this.errorMessage = 'Invalid login response. Please try again.';
            return;
          }
          const destination = res.role === 'ROLE_ADMIN' ? '/admin' : '/dashboard';
          this.router.navigate([destination]);
        },
        error: (error) => {
          this.errorMessage =
            error.error?.message || 'Invalid email or password';
        }
      });
  }

  loginWithGoogle(): void {
    this.authService.loginWithOAuth('google');
  }

  loginWithGithub(): void {
    this.authService.loginWithOAuth('github');
  }
}