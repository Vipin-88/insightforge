import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, Observable, Subject, throwError } from 'rxjs';
import { ApiError } from './api-response.types';

@Injectable({ providedIn: 'root' })
export class HttpService {
  private readonly unauthorized = new Subject<string>();
  readonly unauthorized$ = this.unauthorized.asObservable();

  constructor(private readonly httpClient: HttpClient) {}

  get<TResponse>(url: string): Observable<TResponse> {
    return this.handle(this.httpClient.get<TResponse>(url, { withCredentials: true }));
  }

  post<TResponse, TRequest extends object = object>(url: string, payload: TRequest): Observable<TResponse> {
    return this.handle(this.httpClient.post<TResponse>(url, payload, { withCredentials: true }));
  }

  put<TResponse, TRequest extends object = object>(url: string, payload: TRequest): Observable<TResponse> {
    return this.handle(this.httpClient.put<TResponse>(url, payload, { withCredentials: true }));
  }

  patch<TResponse, TRequest extends object = object>(url: string, payload: TRequest): Observable<TResponse> {
    return this.handle(this.httpClient.patch<TResponse>(url, payload, { withCredentials: true }));
  }

  delete<TResponse>(url: string): Observable<TResponse> {
    return this.handle(this.httpClient.delete<TResponse>(url, { withCredentials: true }));
  }

  private handle<TResponse>(request: Observable<TResponse>): Observable<TResponse> {
    return request.pipe(
      catchError((error: unknown) => {
        const apiError = this.toApiError(error);
        if (apiError instanceof ApiError && apiError.code === 401) this.unauthorized.next(apiError.message);
        return throwError(() => apiError);
      }),
    );
  }

  private toApiError(error: unknown): unknown {
    if (!(error instanceof HttpErrorResponse)) return error;
    const body = error.error as { message?: unknown } | string | null;
    const message = typeof body === 'string'
      ? body
      : typeof body?.message === 'string'
        ? body.message
        : error.message;
    return new ApiError(error.status, message || 'The request failed.');
  }
}
