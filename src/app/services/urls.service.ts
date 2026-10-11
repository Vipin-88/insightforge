import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class UrlsService {
  readonly auth = {
    login: '/api/auth/login',
    session: '/api/auth/session',
    logout: '/api/auth/logout',
  };
}
