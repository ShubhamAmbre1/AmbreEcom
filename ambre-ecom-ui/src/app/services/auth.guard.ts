import { inject } from '@angular/core';
import { CanActivateFn, RedirectFunction, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';

export const homeRedirect: RedirectFunction = () => {
  const authService = inject(AuthService);
  return authService.isAccessTokenValid() || authService.getRefreshToken()
    ? '/products'
    : '/login';
};

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAccessTokenValid()) {
    return true;
  }

  if (!authService.isAccessTokenExpired()) {
    authService.clearSession();
    return router.createUrlTree(['/login']);
  }

  return authService.refreshSession().pipe(
    map(() => {
      if (authService.isAccessTokenValid()) {
        return true;
      }
      authService.clearSession();
      return router.createUrlTree(['/login']);
    }),
    catchError(() => {
      authService.clearSession();
      return of(router.createUrlTree(['/login']));
    })
  );
};

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.getRole() === 'ROLE_ADMIN'
    ? true
    : router.createUrlTree(['/dashboard']);
};
