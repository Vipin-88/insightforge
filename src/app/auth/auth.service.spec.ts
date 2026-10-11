import { webcrypto } from 'node:crypto';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideState, provideStore } from '@ngrx/store';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from './auth.service';
import { authFeature } from './state/auth.state';
import { SessionStorageService } from './session-storage.service';
import { HttpService, USE_MOCK_BACKEND } from '../services/http.service';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { StorageService } from '../../mock-backend/storage/storage.service';
import { EncryptedStorageService } from '../common/storage/encrypted-storage.service';
import { MockBackendService } from '../../mock-backend/mock-backend.service';
import { routes } from '../app.routes';

const credentials = { email: 'vipin.ks@insightforge.demo', password: 'InsightForge@2026' };

describe('Authentication integration', () => {
  function configure(useMockBackend = true) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: USE_MOCK_BACKEND, useValue: useMockBackend },
        provideRouter(routes),
        provideStore(),
        provideState(authFeature),
      ],
    });
    return TestBed.inject(AuthService);
  }

  beforeEach(() => {
    vi.stubGlobal('crypto', webcrypto);
    localStorage.clear();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('logs in through the API without tokens, restores encrypted data, and revokes logout', async () => {
    let auth = configure();
    const gateway = vi.spyOn(TestBed.inject(MockBackendService), 'post');
    await firstValueFrom(auth.signIn(credentials));
    expect(gateway).toHaveBeenCalledWith('/api/auth/login', credentials, undefined);
    expect(auth.user()?.name).toBe('Vipin KS');
    expect(auth.isSignedIn()).toBe(true);
    expect(localStorage.getItem('masterData')).not.toContain(credentials.email);
    expect(localStorage.getItem('mockBackend')).not.toContain(credentials.password);
    const savedSession = await TestBed.inject(SessionStorageService).read();
    expect(savedSession?.user.name).toBe('Vipin KS');

    TestBed.resetTestingModule();
    auth = configure();
    await auth.restoreSession();
    expect(auth.isSignedIn()).toBe(true);
    const restoredSession = await TestBed.inject(SessionStorageService).read();
    expect(restoredSession).toEqual(savedSession);
    await auth.signOut();
    expect(localStorage.getItem('masterData')).toBeNull();
    expect(localStorage.getItem('mockBackend')).not.toBeNull();
    const response = await TestBed.inject(MockBackendService).post(
      '/api/auth/session',
      { apiToken: savedSession!.apiToken },
      savedSession!.headerToken,
    );
    expect(response.header.code).toBe(401);
  }, 15000);

  it('rejects wrong credentials and missing authorization', async () => {
    const auth = configure();
    await expect(
      firstValueFrom(auth.signIn({ ...credentials, password: 'wrong' })),
    ).rejects.toThrow('Invalid credentials. Please try again.');
    expect(localStorage.getItem('masterData')).toBeNull();
    await firstValueFrom(auth.signIn(credentials));
    const session = await TestBed.inject(SessionStorageService).read();
    const response = await TestBed.inject(MockBackendService).post('/api/auth/session', {
      apiToken: session!.apiToken,
    });
    expect(response.header.code).toBe(401);
  }, 10000);

  it('preserves corrupt stored data and presents a recoverable notice', async () => {
    localStorage.setItem('masterData', 'corrupted');
    const auth = configure();
    await auth.restoreSession();
    expect(auth.isSignedIn()).toBe(false);
    expect(auth.notice()).toContain('Saved data could not be read');
    expect(localStorage.getItem('masterData')).toBe('corrupted');
  });

  it('clears signed-in state when another tab signs out', async () => {
    const auth = configure();
    await firstValueFrom(auth.signIn(credentials));
    window.dispatchEvent(new StorageEvent('storage', { key: 'masterData', newValue: null }));
    expect(auth.isSignedIn()).toBe(false);
    expect(auth.user()).toBeNull();
  });

  it('does not restore malformed session data as a signed-in user', async () => {
    const auth = configure();
    await TestBed.inject(EncryptedStorageService).write('masterData', { storageVersion: 1 });
    await auth.restoreSession();
    expect(auth.isSignedIn()).toBe(false);
    expect(auth.notice()).toContain('Saved session data is invalid');
    expect(localStorage.getItem('masterData')).not.toBeNull();
  });

  it('does not log out for public API 401s or responses belonging to an older login', async () => {
    const auth = configure();
    await firstValueFrom(auth.signIn(credentials));
    const session = await TestBed.inject(SessionStorageService).read();
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
    vi.spyOn(TestBed.inject(MockBackendService), 'post').mockResolvedValue({ header: { code: 401, message: 'Rejected.' }, response: null });
    const http = TestBed.inject(HttpService);
    await expect(firstValueFrom(http.callApiPost('/api/public', {}))).rejects.toMatchObject({ code: 401 });
    await expect(firstValueFrom(http.callApiPost('/api/protected', {}, { ...session!, apiToken: 'old-token' }))).rejects.toMatchObject({ code: 401 });
    expect(auth.isSignedIn()).toBe(true);
    expect(navigation).not.toHaveBeenCalled();
  });

  it('redirects guests to Login and authenticated visitors to Home', async () => {
    const auth = configure();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/home');
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(harness.routeNativeElement?.textContent).toContain('Welcome back');
    await firstValueFrom(auth.signIn(credentials));
    await harness.navigateByUrl('/home');
    await harness.navigateByUrl('/login');
    expect(TestBed.inject(Router).url).toBe('/home');
    expect(harness.routeNativeElement?.textContent).toContain('Vipin KS');
  }, 15000);

  it('keeps sessions valid after time passes and makes no automatic refresh requests', async () => {
    let auth = configure();
    await firstValueFrom(auth.signIn(credentials));
    const session = await TestBed.inject(SessionStorageService).read();
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 365 * 24 * 60 * 60 * 1000);
    expect(auth.isSignedIn()).toBe(true);
    const response = await TestBed.inject(MockBackendService).post('/api/auth/session', { apiToken: session!.apiToken }, session!.headerToken);
    expect(response.header.code).toBe(200);

    TestBed.resetTestingModule();
    auth = configure();
    const gateway = vi.spyOn(TestBed.inject(MockBackendService), 'post');
    await auth.restoreSession();
    expect(auth.isSignedIn()).toBe(true);
    document.dispatchEvent(new Event('pointerdown'));
    document.dispatchEvent(new Event('keydown'));
    expect(gateway).not.toHaveBeenCalled();
  });

  it('clears authentication when a protected mock API rejects a revoked session', async () => {
    const auth = configure();
    await firstValueFrom(auth.signIn(credentials));
    const session = await TestBed.inject(SessionStorageService).read();
    await TestBed.inject(Router).navigateByUrl('/home');
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
    await TestBed.inject(StorageService).update(database => { database.authSessions = []; });
    await expect(firstValueFrom(TestBed.inject(HttpService).callApiPost('/api/auth/session', {}, session!))).rejects.toMatchObject({ code: 401 });
    expect(navigation).toHaveBeenCalledWith('/login');
    expect(auth.isSignedIn()).toBe(false);
    expect(auth.user()).toBeNull();
    expect(localStorage.getItem('masterData')).toBeNull();
    expect(localStorage.getItem('mockBackend')).not.toBeNull();
    expect(auth.notice()).toContain('no longer valid');
  });

  it('keeps the session and reports a mock 403 permission error', async () => {
    const auth = configure();
    await firstValueFrom(auth.signIn(credentials));
    vi.spyOn(TestBed.inject(MockBackendService), 'post').mockResolvedValue({ header: { code: 403, message: 'Permission denied.' }, response: null });
    await expect(auth.signOut()).rejects.toMatchObject({ code: 403, message: 'Permission denied.' });
    expect(auth.isSignedIn()).toBe(true);
    expect(localStorage.getItem('masterData')).not.toBeNull();
  });

  for (const status of [401, 403, 500, 0]) {
    it('handles real HTTP status ' + status + ' without treating other failures as logout', async () => {
      // Seed persisted login information, then recreate the app with the real HTTP adapter.
      let auth = configure();
      await firstValueFrom(auth.signIn(credentials));
      const session = await TestBed.inject(SessionStorageService).read();
      TestBed.resetTestingModule();
      auth = configure(false);
      await auth.restoreSession();
      const router = TestBed.inject(Router);
      const navigation = vi.spyOn(router, 'navigateByUrl');
    const result = firstValueFrom(TestBed.inject(HttpService).callApiPost('/api/protected', {}, session!));
      const rejection = expect(result).rejects.toMatchObject({ code: status });
      const controller = TestBed.inject(HttpTestingController);
      const request = controller.expectOne('/api/protected');
      expect(request.request.headers.get('Authorization')).toBe(session!.headerToken);
      expect(request.request.body.apiToken).toBe(session!.apiToken);
      if (status === 0) {
        request.error(new ProgressEvent('error'));
      } else {
        request.flush({ header: { message: 'Backend rejection.' } }, { status, statusText: 'Rejected' });
      }
      await rejection;
      expect(auth.isSignedIn()).toBe(status !== 401);
      if (status === 401) {
        expect(navigation).toHaveBeenCalledWith('/login');
        expect(localStorage.getItem('masterData')).toBeNull();
      } else {
        expect(navigation).not.toHaveBeenCalled();
        expect(localStorage.getItem('masterData')).not.toBeNull();
      }
      controller.verify();
    });
  }
});
