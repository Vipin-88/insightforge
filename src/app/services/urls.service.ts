import { Injectable } from '@angular/core';

export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiEndpoint {
  readonly method: ApiMethod;
  readonly url: string;
}

const API_ENDPOINTS = {
  login: {
    method: 'POST',
    url: '/api/auth/login',
  },
  session: {
    method: 'GET',
    url: '/api/auth/session',
  },
  logout: {
    method: 'POST',
    url: '/api/auth/logout',
  },
} as const satisfies Record<string, ApiEndpoint>;

export type ApiAction = keyof typeof API_ENDPOINTS;

@Injectable({ providedIn: 'root' })
export class UrlsService {
  readonly urlObject = API_ENDPOINTS;

  get(action: ApiAction): ApiEndpoint {
    return this.urlObject[action];
  }
}
