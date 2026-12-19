import { provideState } from '@ngrx/store';
import { surveyDesignerFeature } from './pages/survey-designer/survey-designer.state';
import type { SurveyDesignerComponent } from './pages/survey-designer/survey-designer.component';
import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    title: 'Sign in | InsightForge',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/login/login-page.component').then((page) => page.LoginPageComponent),
  },
  {
    path: 'forgot-password',
    title: 'Forgot password | InsightForge',
    loadComponent: () =>
      import('./pages/password-recovery/password-recovery.component').then(
        (page) => page.PasswordRecoveryComponent,
      ),
  },
  {
    path: 'reset-password',
    title: 'Reset password | InsightForge',
    loadComponent: () =>
      import('./pages/password-recovery/password-recovery.component').then(
        (page) => page.PasswordRecoveryComponent,
      ),
  },
  {
    path: 'surveys/:id/preview',
    title: 'Survey preview | InsightForge',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/survey-preview/survey-preview.component').then(
        (page) => page.SurveyPreviewComponent,
      ),
  },
  {
    path: 'profile',
    title: 'My profile | InsightForge',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/profile/profile.component').then((page) => page.ProfileComponent),
  },
  {
    path: 'home',
    title: 'Home | InsightForge',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/home/home-page.component').then((page) => page.HomePageComponent),
  },
  {
    path: 'surveys/:id/edit',
    providers: [provideState(surveyDesignerFeature)],
    canDeactivate: [(component: SurveyDesignerComponent) => component.canLeavePage()],
    title: 'Survey Designer | InsightForge',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/survey-designer/survey-designer.component').then(
        (page) => page.SurveyDesignerComponent,
      ),
  },
  {
    path: 'surveys/:id/publish',
    title: 'Publish survey | InsightForge',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/survey-publish/survey-publish.component').then(
        (page) => page.SurveyPublishComponent,
      ),
  },
  {
    path: 'surveys/:id/reports',
    title: 'Reports | InsightForge',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/survey-reports/survey-reports.component').then(
        (page) => page.SurveyReportsComponent,
      ),
  },
  {
    path: 'surveys/:id',
    pathMatch: 'full',
    redirectTo: 'surveys/:id/edit',
  },
  { path: '**', redirectTo: 'login' },
];
