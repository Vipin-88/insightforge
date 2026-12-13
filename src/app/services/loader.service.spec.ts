import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { App } from '../app.component';
import { loaderInterceptor, LoaderService } from './loader.service';

describe('Global loader', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([loaderInterceptor])), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.inject(HttpTestingController).verify();
  });

  it('shows one bar until both HTTP and Supabase requests finish', async () => {
    const fixture = TestBed.createComponent(App);
    const loader = TestBed.inject(LoaderService);
    const bars = () => fixture.nativeElement.querySelectorAll('mat-progress-bar').length;
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('ok'));
    TestBed.inject(HttpClient).get('/surveys').subscribe();
    const pending = loader.fetch('/responses');
    fixture.detectChanges();
    expect(bars()).toBe(1);
    await pending;
    fixture.detectChanges();
    expect(bars()).toBe(1);
    TestBed.inject(HttpTestingController).expectOne('/surveys').flush([]);
    fixture.detectChanges();
    expect(bars()).toBe(0);
  });

  it('clears failed fetches and cancelled HTTP requests', async () => {
    const loader = TestBed.inject(LoaderService);
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    await expect(loader.fetch('/responses')).rejects.toThrow('offline');
    expect(loader.loading()).toBe(false);
    const subscription = TestBed.inject(HttpClient).get('/surveys').subscribe();
    TestBed.inject(HttpTestingController).expectOne('/surveys');
    expect(loader.loading()).toBe(true);
    subscription.unsubscribe();
    expect(loader.loading()).toBe(false);
  });
});
