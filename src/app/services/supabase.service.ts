import { inject, Injectable } from '@angular/core';
import { LoaderService } from './loader.service';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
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
    }

    return this.client;
  }
}
