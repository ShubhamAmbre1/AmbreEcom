import { Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register';
import { adminGuard, authGuard, homeRedirect } from './services/auth.guard';

const loadPortal = () =>
  import('./portal/portal-layout').then(m => m.PortalLayout);

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'register',
    component: RegisterComponent
  },
  {
    path: '',
    redirectTo: homeRedirect,
    pathMatch: 'full'
  },
  {
  path: 'dashboard',
  canActivate: [authGuard],
  children: [
    {
      path: '',
      redirectTo: '/products',
      pathMatch: 'full'
    }
  ]
  },
  {
  path: 'admin',
  loadComponent: loadPortal,
  data: { mode: 'admin' },
  canActivate: [authGuard, adminGuard],
  children: [
    {
      path: '',
      loadComponent: () =>
        import('./admin/admin-dashboard').then(m => m.AdminDashboard)
    },
    {
      path: 'orders',
      loadComponent: () => import('./orders/orders').then(m => m.Orders),
      data: { mode: 'admin' }
    },
    {
      path: 'inventory',
      loadComponent: () =>
        import('./admin/inventory/inventory').then(m => m.Inventory)
    }
  ]
  },
  {
  path: '',
  loadComponent: loadPortal,
  data: { mode: 'user' },
  canActivate: [authGuard],
  children: [
    {
      path: 'products',
      loadComponent: () =>
        import('./products/products').then(m => m.Products)
    },
    {
      path: 'wishlist',
      loadComponent: () =>
        import('./wishlist/wishlist').then(m => m.Wishlist)
    },
    {
      path: 'orders',
      loadComponent: () => import('./orders/orders').then(m => m.Orders),
      data: { mode: 'user' }
    },
    {
      path: 'profile',
      loadComponent: () => import('./profile/profile').then(m => m.Profile)
    }
  ]
  },
  {
  path: '**',
  redirectTo: 'products'
  }
];