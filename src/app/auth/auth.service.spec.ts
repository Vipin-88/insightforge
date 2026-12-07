import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideState, provideStore } from '@ngrx/store';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from './auth.service';
import { authFeature } from './state/auth.state';

describe('AuthService', () => {
  const navigateByUrl = vi.fn().mockResolvedValue(true);
  let auth: AuthService;

  beforeEach(() => {
    navigateByUrl.mockClear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideStore(),
        provideState(authFeature),
        { provide: Router, useValue: { navigateByUrl } },
      ],
    });
    auth = TestBed.inject(AuthService);
  });

  it('restores the temporary demo session', async () => {
    sessionStorage.setItem('insightforge.demo-session', 'true');
    await auth.restoreSession();
    expect(auth.user()?.email).toBe('owner@insightforge.com');
  });

  it('signs in with the temporary demo credentials', async () => {
    await firstValueFrom(auth.signIn({
      email: 'owner@insightforge.com',
      password: 'InsightForge@123',
    }));
    expect(auth.isSignedIn()).toBe(true);
    expect(sessionStorage.getItem('insightforge.demo-session')).toBe('true');
  });

  it('rejects incorrect demo credentials', async () => {
    await expect(firstValueFrom(auth.signIn({
      email: 'wrong@example.com',
      password: 'wrong',
    }))).rejects.toMatchObject({
      code: 401,
      message: 'Incorrect email or password.',
    });
    expect(auth.isSignedIn()).toBe(false);
  });

  it('signs out and clears the temporary demo session', async () => {
    await firstValueFrom(auth.signIn({
      email: 'owner@insightforge.com',
      password: 'InsightForge@123',
    }));
    await auth.signOut();

    expect(auth.isSignedIn()).toBe(false);
    expect(sessionStorage.getItem('insightforge.demo-session')).toBeNull();
    expect(navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
