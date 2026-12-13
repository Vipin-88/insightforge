import { provideState } from '@ngrx/store';
import { surveyDesignerFeature } from './home/survey-designer/survey-designer.state';
import type { SurveyDesignerComponent } from './home/survey-designer/survey-designer.component';
import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './common/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    title: 'Sign in | InsightForge',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./auth/login/login-page.component').then((page) => page.LoginPageComponent),
  },
  {
    path: 'profile',
    title: 'My profile | InsightForge',
    canActivate: [authGuard],
    loadComponent: () => import('./auth/profile/profile.component').then(page => page.ProfileComponent),
  },
  {
    path: 'home',
    title: 'Home | InsightForge',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./home/home-page/home-page.component').then((page) => page.HomePageComponent),
  },
  {
    path: 'surveys/:id/edit',
    providers: [provideState(surveyDesignerFeature)],
    canDeactivate: [(component: SurveyDesignerComponent) => component.canLeavePage()],
    title: 'Survey Designer | InsightForge',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./home/survey-designer/survey-designer.component').then(
        (page) => page.SurveyDesignerComponent,
      ),
  },
  {
    path: 'surveys/:id/publish',
    title: 'Publish survey | InsightForge',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./home/survey-publish/survey-publish.component').then(
        (page) => page.SurveyPublishComponent,
      ),
  },
  {
    path: 'surveys/:id/reports',
    title: 'Reports | InsightForge',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./home/survey-reports/survey-reports.component').then(page => page.SurveyReportsComponent),
  },
  {
    path: 'surveys/:id',
    pathMatch: 'full',
    redirectTo: 'surveys/:id/edit',
  },
  { path: '**', redirectTo: 'login' },
];
