import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'discover' },
  {
    path: 'discover',
    loadComponent: () =>
      import('./features/discover/discover.component').then((m) => m.DiscoverComponent),
  },
  {
    path: 'blade/:slug',
    loadComponent: () =>
      import('./features/equipment-detail/equipment-detail.component').then(
        (m) => m.EquipmentDetailComponent
      ),
    data: { targetType: 'BLADE' },
  },
  {
    path: 'rubber/:slug',
    loadComponent: () =>
      import('./features/equipment-detail/equipment-detail.component').then(
        (m) => m.EquipmentDetailComponent
      ),
    data: { targetType: 'RUBBER' },
  },
  {
    path: 'admin',
    loadComponent: () =>
      import('./features/equipment-admin/equipment-admin.component').then(
        (m) => m.EquipmentAdminComponent
      ),
  },
  {
    path: 'stats',
    loadComponent: () =>
      import('./features/stats/stats.component').then((m) => m.StatsComponent),
  },
  {
    path: 'favorites',
    loadComponent: () =>
      import('./features/favorites/favorites.component').then((m) => m.FavoritesComponent),
  },
  {
    path: 'account',
    loadComponent: () =>
      import('./features/auth/account.component').then((m) => m.AccountComponent),
  },
  {
    path: 'users',
    loadComponent: () =>
      import('./features/user-admin/user-admin.component').then((m) => m.UserAdminComponent),
  },
  { path: '**', redirectTo: 'discover' },
];
