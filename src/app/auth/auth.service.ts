import { DestroyRef, Injectable, Signal, signal } from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { firstValueFrom, map, Observable, tap } from 'rxjs';
import { HttpService } from '../services/http.service';
import { UrlsService } from '../services/urls.service';
import { ApiError } from '../services/api-response.types';
import { LoginCredentials, AuthUser } from './auth.types';
import { authFeature, sessionCleared, sessionRestored } from './state/auth.state';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user: Signal<AuthUser | null>;
  readonly notice = signal('');

  constructor(private readonly http: HttpService, private readonly urls: UrlsService, private readonly store: Store, private readonly router: Router, private readonly destroyRef: DestroyRef) {
    this.user = this.store.selectSignal(authFeature.selectUser);

    this.http.unauthorized$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((message) => {
      if (!this.isSignedIn()) return;
      this.notice.set(message);
      this.clearUser();
      void this.router.navigateByUrl('/login');
    });
  }

  async restoreSession(): Promise<void> {
    try {
      const user = await firstValueFrom(this.http.get<AuthUser>(this.urls.auth.session));
      this.store.dispatch(sessionRestored({ user }));
    } catch (error) {
      this.clearUser();
      if (!(error instanceof ApiError) || error.code !== 401) {
        this.notice.set('Unable to verify your session. Please sign in again.');
      }
    }
  }

  signIn(credentials: LoginCredentials): Observable<void> {
    return this.http.post<AuthUser, LoginCredentials>(this.urls.auth.login, credentials).pipe(
      tap((user) => this.store.dispatch(sessionRestored({ user }))),
      tap(() => this.notice.set('')),
      map(() => undefined),
    );
  }

  async signOut(): Promise<void> {
    if (this.isSignedIn()) {
      try {
        await firstValueFrom(this.http.post<void>(this.urls.auth.logout, {}));
      } catch (error) {
        if (!(error instanceof ApiError) || error.code !== 401) throw error;
      }
    }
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
