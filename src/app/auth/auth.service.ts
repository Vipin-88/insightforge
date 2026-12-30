import { Injectable, Signal, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { from, map, Observable } from 'rxjs';
import { ApiError } from '../services/api-response.types';
import { SupabaseService } from '../services/supabase.service';
import type { User, UserAttributes } from '@supabase/supabase-js';
import { LoginCredentials, AuthUser, ProfileDetails } from './auth.types';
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

  async updateProfile(profile: ProfileDetails): Promise<AuthUser> {
    const changes: UserAttributes = {
      data: { full_name: profile.name.trim(), avatar_url: profile.avatarUrl.trim() },
    };
    if (profile.email !== this.user()?.email) changes.email = profile.email;
    return this.updateAccount(changes);
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await this.updateAccount({ current_password: currentPassword, password: newPassword });
  }

  private async updateAccount(changes: UserAttributes): Promise<AuthUser> {
    const { data, error } = await this.supabase.getClient().auth.updateUser(changes);
    if (error) throw new ApiError(error.status ?? 400, error.message);
    const user = this.toAuthUser(data.user);
    if (this.user()?.id === user.id) this.store.dispatch(sessionRestored({ user }));
    return user;
  }

  private toAuthUser(user: User): AuthUser {
    const email = user.email ?? '';
    const name = user.user_metadata?.['full_name'];
    const avatar = user.user_metadata?.['avatar_url'];
    return {
      id: user.id,
      createdAt: user.created_at,
      lastSignIn: user.last_sign_in_at,
      pendingEmail: user.new_email,
      avatarUrl: typeof avatar === 'string' && avatar.startsWith('https://') ? avatar : '',
      name:
        typeof name === 'string' && name.trim()
          ? name
          : email.split('@')[0] || 'InsightForge Owner',
      email,
    };
  }

  private clearUser(): void {
    this.store.dispatch(sessionCleared());
  }
}
