import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideState, provideStore } from '@ngrx/store';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { SupabaseService } from '../services/supabase.service';
import { AuthService } from './auth.service';
import { authFeature } from './state/auth.state';

describe('AuthService', () => {
  const navigateByUrl = vi.fn().mockResolvedValue(true);
  let auth: AuthService;
  const user = {
    id: 'u1',
    email: 'owner@example.com',
    created_at: '2026-01-01',
    last_sign_in_at: '2026-02-01',
  };
  const client = {
    getUser: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    updateUser: vi.fn(),
  };

  beforeEach(() => {
    navigateByUrl.mockClear();
    client.getUser.mockResolvedValue({ data: { user }, error: null });
    TestBed.configureTestingModule({
      providers: [
        provideStore(),
        {
          provide: SupabaseService,
          useValue: { isConfigured: true, getClient: () => ({ auth: client }) },
        },
        provideState(authFeature),
        { provide: Router, useValue: { navigateByUrl } },
      ],
    });
    auth = TestBed.inject(AuthService);
  });

  it('restores the Supabase account with its sign-in and creation dates', async () => {
    await auth.restoreSession();
    expect(auth.user()).toMatchObject({
      email: user.email,
      createdAt: user.created_at,
      lastSignIn: user.last_sign_in_at,
    });
  });

  it('signs in with Supabase credentials', async () => {
    client.signInWithPassword.mockResolvedValue({ data: { user }, error: null });
    await firstValueFrom(auth.signIn({ email: user.email, password: 'test' }));
    expect(auth.isSignedIn()).toBe(true);
  });

  it('rejects invalid credentials', async () => {
    client.signInWithPassword.mockResolvedValue({ data: { user: null }, error: { status: 401 } });
    await expect(
      firstValueFrom(auth.signIn({ email: user.email, password: 'wrong' })),
    ).rejects.toMatchObject({ code: 401 });
    expect(auth.isSignedIn()).toBe(false);
  });

  it('signs out and clears account details', async () => {
    await auth.restoreSession();
    await auth.signOut();
    expect(client.signOut).toHaveBeenCalled();
    expect(auth.isSignedIn()).toBe(false);
    expect(navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('uses the confirmed email until Supabase completes an email change', async () => {
    await auth.restoreSession();
    const email = 'new@example.com';
    const data = { full_name: 'Alex', avatar_url: 'https://example.com/picture.png' };
    client.updateUser.mockResolvedValue({
      data: { user: { ...user, new_email: email, user_metadata: data } },
      error: null,
    });
    await auth.updateProfile({ name: 'Alex', email, avatarUrl: data.avatar_url });
    expect(client.updateUser).toHaveBeenCalledWith({ email, data });
    expect(auth.user()).toMatchObject({
      name: 'Alex',
      email: user.email,
      pendingEmail: email,
      avatarUrl: data.avatar_url,
    });
  });

  it('sends password changes only to Supabase', async () => {
    await auth.restoreSession();
    client.updateUser.mockResolvedValue({ data: { user }, error: null });
    await auth.changePassword('old-password', 'new-password');
    expect(client.updateUser).toHaveBeenCalledWith({
      current_password: 'old-password',
      password: 'new-password',
    });
    expect(auth.user()).not.toHaveProperty('password');
  });
});
