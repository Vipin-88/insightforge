import { inject, Injectable, signal } from '@angular/core';
import { LoaderService } from './loader.service';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private readonly recoveryUserId = signal<string | undefined>(undefined);

  get hasRecoverySession(): boolean {
    return !!this.recoveryUserId();
  }

  async sendResetEmail(email: string): Promise<void> {
    const { error } = await this.getClient().auth.resetPasswordForEmail(email, {
      redirectTo: new URL('/reset-password', window.location.origin).href,
    });
    if (error) throw error;
  }

  async resetPassword(password: string): Promise<void> {
    const auth = this.getClient().auth;
    const { data } = await auth.getUser();
    if (!data.user || data.user.id !== this.recoveryUserId())
      throw new Error('Invalid recovery session');
    const { error } = await auth.updateUser({ password });
    if (error) throw error;
    this.recoveryUserId.set(undefined);
  }
  private readonly loader = inject(LoaderService);
  private client: SupabaseClient | null = null;

  get isConfigured(): boolean {
    return Boolean(environment.supabaseUrl && environment.supabasePublishableKey);
  }

  getClient(): SupabaseClient {
    if (!this.isConfigured) {
      throw new Error('Supabase is not configured yet.');
    }

    if (!this.client) {
      this.client = createClient(environment.supabaseUrl, environment.supabasePublishableKey, {
        global: { fetch: this.loader.fetch },
        auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
      });
      this.client.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') this.recoveryUserId.set(session?.user.id);
        if (event === 'SIGNED_OUT' || event === 'SIGNED_IN') this.recoveryUserId.set(undefined);
      });
    }

    return this.client;
  }
}
