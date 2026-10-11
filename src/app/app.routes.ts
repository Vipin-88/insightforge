import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './common/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    title: 'Sign in | InsightForge',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/login/login-page.component').then((page) => page.LoginPageComponent),
  },
  {
    path: 'home',
    title: 'Home | InsightForge',
    canActivate: [authGuard],
    loadComponent: () => import('./home/home-page/home-page.component').then((page) => page.HomePageComponent),
  },
  { path: '**', redirectTo: 'login' },
];
