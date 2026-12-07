import { Injectable, Signal, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable, of, throwError } from 'rxjs';
import { ApiError } from '../services/api-response.types';
import { LoginCredentials, AuthUser } from './auth.types';
import { authFeature, sessionCleared, sessionRestored } from './state/auth.state';

const DEMO_EMAIL = 'owner@insightforge.com';
const DEMO_PASSWORD = 'InsightForge@123';
const DEMO_SESSION_KEY = 'insightforge.demo-session';
const DEMO_USER: AuthUser = {
  id: 'demo-owner',
  name: 'InsightForge Owner',
  email: DEMO_EMAIL,
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user: Signal<AuthUser | null>;
  readonly notice = signal('');

  constructor(
    private readonly store: Store,
    private readonly router: Router,
  ) {
    this.user = this.store.selectSignal(authFeature.selectUser);
  }

  async restoreSession(): Promise<void> {
    if (sessionStorage.getItem(DEMO_SESSION_KEY) === 'true') {
      this.store.dispatch(sessionRestored({ user: DEMO_USER }));
      return;
    }

    this.clearUser();
  }

  signIn(credentials: LoginCredentials): Observable<void> {
    const emailMatches = credentials.email.toLowerCase() === DEMO_EMAIL;
    const passwordMatches = credentials.password === DEMO_PASSWORD;

    if (!emailMatches || !passwordMatches) {
      return throwError(() => new ApiError(401, 'Incorrect email or password.'));
    }

    sessionStorage.setItem(DEMO_SESSION_KEY, 'true');
    this.store.dispatch(sessionRestored({ user: DEMO_USER }));
    this.notice.set('');
    return of(undefined);
  }

  async signOut(): Promise<void> {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    this.clearUser();
    await this.router.navigateByUrl('/login');
  }

  isSignedIn(): boolean {
    return this.user() !== null;
  }

  private clearUser(): void {
    this.store.dispatch(sessionCleared());
  }
}
