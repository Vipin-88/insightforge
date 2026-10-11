import { Inject, Injectable, InjectionToken } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, defer, Observable, Subject, tap, throwError } from 'rxjs';
import { MockBackendService } from '../../mock-backend/mock-backend.service';
import { AuthSession } from '../auth/auth.types';
import { ApiError, ApiResponse } from './api-response.types';

export const USE_MOCK_BACKEND = new InjectionToken<boolean>('USE_MOCK_BACKEND', {
  providedIn: 'root',
  factory: () => true,
});

@Injectable({ providedIn: 'root' })
export class HttpService {
  private readonly unauthorized = new Subject<{ apiToken: string; message: string }>();
  readonly unauthorized$ = this.unauthorized.asObservable();

  constructor(private readonly mockBackend: MockBackendService, private readonly httpClient: HttpClient, @Inject(USE_MOCK_BACKEND) private readonly useMockBackend: boolean) {}

  callApiPost<TResponse, TRequest extends object = object>(url: string, payload: TRequest, session?: AuthSession): Observable<ApiResponse<TResponse>> {
    const body = session ? { ...payload, apiToken: session.apiToken } : payload;
    const headers = session ? { Authorization: session.headerToken } : undefined;
    const request = this.useMockBackend ? defer(() => this.mockBackend.post(url, body, session?.headerToken) as Promise<ApiResponse<TResponse>>) : this.httpClient.post<ApiResponse<TResponse>>(url, body, { headers });

    return request.pipe(
      tap((response) => {
        if (response.header.code >= 400) throw new ApiError(response.header.code, response.header.message);
      }),
      catchError((error: unknown) => {
        // Real HTTP failures and mock response envelopes share the same error handling.
        const apiError = error instanceof HttpErrorResponse ? new ApiError(error.status, error.error?.header?.message || error.error?.message || error.message) : error;
        if (session && apiError instanceof ApiError && apiError.code === 401) {
          this.unauthorized.next({ apiToken: session.apiToken, message: apiError.message });
        }
        return throwError(() => apiError);
      }),
    );
  }
}
