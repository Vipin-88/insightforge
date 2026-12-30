import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable, Subject, throwError } from 'rxjs';
import { ApiError } from './api-response.types';
import { ApiAction, UrlsService } from './urls.service';

export interface CallApiOptions<TRequest extends object = object> {
  readonly body?: TRequest;
  readonly headers?: HttpHeaders;
  readonly params?: HttpParams;
  readonly withCredentials?: boolean;
}

@Injectable({ providedIn: 'root' })
export class HttpService {
  private readonly unauthorized = new Subject<string>();
  readonly unauthorized$ = this.unauthorized.asObservable();

  constructor(
    private readonly httpClient: HttpClient,
    private readonly urlsService: UrlsService,
  ) {}

  callApi<TResponse, TRequest extends object = object>(
    action: ApiAction,
    options: CallApiOptions<TRequest> = {},
  ): Observable<TResponse> {
    const endpoint = this.urlsService.get(action);

    return this.handle(
      this.httpClient.request<TResponse>(endpoint.method, endpoint.url, {
        body: options.body,
        headers: options.headers,
        params: options.params,
        withCredentials: options.withCredentials ?? true,
      }),
    );
  }

  private handle<TResponse>(request: Observable<TResponse>): Observable<TResponse> {
    return request.pipe(
      catchError((error: unknown) => {
        const apiError = this.toApiError(error);
        if (apiError instanceof ApiError && apiError.code === 401) {
          this.unauthorized.next(apiError.message);
        }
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
