import { DestroyRef, Injectable, Signal, signal } from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { defer, firstValueFrom, fromEvent, Observable, switchMap, tap } from 'rxjs';
import { HttpService } from '../services/http.service';
import { UrlsService } from '../services/urls.service';
import { ApiError, ApiResponse } from '../services/api-response.types';
import { AuthSession, LoginCredentials, AuthUser } from './auth.types';
import { SessionStorageService } from './session-storage.service';
import { authFeature, sessionCleared, sessionRestored } from './state/auth.state';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private session: AuthSession | null = null;
  readonly user: Signal<AuthUser | null>;
  readonly notice = signal('');

  constructor(private readonly http: HttpService, private readonly urls: UrlsService, private readonly storage: SessionStorageService, private readonly store: Store, private readonly router: Router, private readonly destroyRef: DestroyRef) {
    this.user = this.store.selectSignal(authFeature.selectUser);

    this.http.unauthorized$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(({ apiToken, message }) => {
      // A late response from an older session must not clear a newer login.
      if (this.session?.apiToken !== apiToken) return;
      this.notice.set(message);
      this.clearSession();
      void this.router.navigateByUrl('/login');
    });

    fromEvent<StorageEvent>(window, 'storage').pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if ((event.key === this.storage.key && event.newValue === null) || event.key === null) {
        const wasSignedIn = this.isSignedIn();
        this.clearInMemorySession();
        if (wasSignedIn) void this.router.navigateByUrl('/login');
      }
    });
  }

  async restoreSession(): Promise<void> {
    try {
      const savedSession = await this.storage.read();
      if (!savedSession) return;
      // Restore the UI locally. Protected API requests decide whether tokens remain valid.
      this.session = savedSession;
      this.store.dispatch(sessionRestored({ user: savedSession.user }));
    } catch (error) {
      this.clearInMemorySession();
      this.notice.set(error instanceof Error ? error.message : 'Unable to restore your session. Please sign in again.');
    }
  }

  signIn(credentials: LoginCredentials): Observable<void> {
    return this.http.callApiPost<AuthSession>(this.urls.auth.login, {
      email: credentials.email,
      password: credentials.password,
    }).pipe(
      switchMap((response) => defer(() => this.acceptSession(response))),
      tap(() => this.notice.set('')),
    );
  }

  async signOut(): Promise<void> {
    const currentSession = this.session;
    if (currentSession) {
      try {
        await firstValueFrom(this.http.callApiPost<AuthSession>(this.urls.auth.logout, {}, currentSession));
      } catch (error) {
        // An already-invalid backend session is also a completed sign-out.
        if (!(error instanceof ApiError) || error.code !== 401) throw error;
      }
    }
    this.clearSession();
    await this.router.navigateByUrl('/login');
  }

  isSignedIn(): boolean {
    return this.session !== null;
  }

  private async acceptSession(response: ApiResponse<AuthSession>): Promise<void> {
    if (!response.response) throw new ApiError(500, 'The login response did not contain a session.');
    await this.storage.save(response.response);
    this.session = response.response;
    this.store.dispatch(sessionRestored({ user: response.response.user }));
  }

  private clearSession(): void {
    this.storage.clear();
    this.clearInMemorySession();
  }

  private clearInMemorySession(): void {
    this.session = null;
    this.store.dispatch(sessionCleared());
  }
}
