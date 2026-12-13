import { HttpInterceptorFn } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { defer, finalize } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LoaderService {
  private readonly pendingRequests = signal(0);
  readonly loading = computed(() => this.pendingRequests() > 0);

  start(): void {
    this.pendingRequests.update(count => count + 1);
  }

  finish(): void {
    this.pendingRequests.update(count => Math.max(0, count - 1));
  }

  // Supabase uses fetch directly, outside Angular's HTTP interceptors.
  readonly fetch: typeof fetch = async (input, options) => {
    this.start();
    try {
      return await globalThis.fetch(input, options);
    } finally {
      this.finish();
    }
  };
}

export const loaderInterceptor: HttpInterceptorFn = (request, next) => {
  const loader = inject(LoaderService);
  return defer(() => {
    loader.start();
    return next(request);
  }).pipe(finalize(() => loader.finish()));
};
