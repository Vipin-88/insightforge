import { Injectable, Signal, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { from, map, Observable } from 'rxjs';
import { ApiError } from '../services/api-response.types';
import { SupabaseService } from '../services/supabase.service';
import { LoginCredentials, AuthUser } from './auth.types';
import { authFeature, sessionCleared, sessionRestored } from './state/auth.state';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user: Signal<AuthUser | null>;
  readonly notice = signal('');
  constructor(
    private readonly store: Store,
    private readonly router: Router,
    private readonly supabase: SupabaseService,
  ) {
    this.user = this.store.selectSignal(authFeature.selectUser);
  }

  async restoreSession(): Promise<void> {
    if (!this.supabase.isConfigured) {
      this.clearUser();
      return;
    }

    try {
      const { data, error } = await this.supabase.getClient().auth.getUser();
      if (error || !data.user) {
        this.clearUser();
        return;
      }
      this.store.dispatch(sessionRestored({ user: this.toAuthUser(data.user) }));
    } catch {
      this.clearUser();
    }
  }

  signIn(credentials: LoginCredentials): Observable<void> {
    if (!this.supabase.isConfigured) {
      return from(Promise.reject(new ApiError(503, 'Supabase is not configured yet.')));
    }

    return from(this.supabase.getClient().auth.signInWithPassword(credentials)).pipe(
      map(({ data, error }) => {
        if (error || !data.user) {
          throw new ApiError(error?.status ?? 401, 'Invalid credentials. Please try again.');
        }

        this.store.dispatch(sessionRestored({ user: this.toAuthUser(data.user) }));
        this.notice.set('');
      }),
    );
  }

  async signOut(): Promise<void> {
    if (this.supabase.isConfigured) {
      await this.supabase.getClient().auth.signOut();
    }
    this.clearUser();
    await this.router.navigateByUrl('/login');
  }

  isSignedIn(): boolean {
    return this.user() !== null;
  }

  private toAuthUser(user: { id: string; email?: string; user_metadata?: Record<string, unknown> }): AuthUser {
    const email = user.email ?? '';
    const name = user.user_metadata?.['full_name'];
    return {
      id: user.id,
      name: typeof name === 'string' && name.trim() ? name : email.split('@')[0] || 'InsightForge Owner',
      email,
    };
  }

  private clearUser(): void {
    this.store.dispatch(sessionCleared());
  }
}
