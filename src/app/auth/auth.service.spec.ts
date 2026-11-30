import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { provideState, provideStore } from '@ngrx/store';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from './auth.service';
import { authFeature } from './state/auth.state';

describe('AuthService', () => {
  const navigateByUrl = vi.fn().mockResolvedValue(true);
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    navigateByUrl.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideStore(),
        provideState(authFeature),
        { provide: Router, useValue: { navigateByUrl } },
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('restores the owner from the real session endpoint', async () => {
    const restoration = auth.restoreSession();
    const request = http.expectOne('/api/auth/session');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ id: 'owner-1', name: 'Owner', email: 'owner@example.com' });
    await restoration;
    expect(auth.user()?.email).toBe('owner@example.com');
  });

  it('signs in through HTTP and stores only the returned user in application state', async () => {
    const signIn = firstValueFrom(auth.signIn({ email: 'owner@example.com', password: 'password' }));
    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({ email: 'owner@example.com', password: 'password' });
    request.flush({ id: 'owner-1', name: 'Owner', email: 'owner@example.com' });
    await signIn;
    expect(auth.isSignedIn()).toBe(true);
  });

  it('treats a missing backend session as signed out', async () => {
    const restoration = auth.restoreSession();
    http.expectOne('/api/auth/session').flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    await restoration;
    expect(auth.isSignedIn()).toBe(false);
    expect(auth.notice()).toBe('');
  });

  it('signs out through HTTP and clears application state', async () => {
    const signIn = firstValueFrom(auth.signIn({ email: 'owner@example.com', password: 'password' }));
    http.expectOne('/api/auth/login').flush({ id: 'owner-1', name: 'Owner', email: 'owner@example.com' });
    await signIn;

    const signOut = auth.signOut();
    const request = http.expectOne('/api/auth/logout');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    request.flush(null);
    await signOut;

    expect(auth.isSignedIn()).toBe(false);
    expect(navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
