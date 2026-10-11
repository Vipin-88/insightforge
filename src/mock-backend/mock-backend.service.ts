import { inject, Injectable } from '@angular/core';
import { ApiResponse } from '../app/services/api-response.types';
import { AuthMockApiService } from './mock-api/auth.mock-api.service';
import { UrlsService } from '../app/services/urls.service';

@Injectable({ providedIn: 'root' })
export class MockBackendService {
  private readonly authApi = inject(AuthMockApiService);
  private readonly urls = inject(UrlsService);

  async post(
    url: string,
    payload: object,
    authorization = '',
  ): Promise<ApiResponse<unknown>> {
    await new Promise((resolve) => setTimeout(resolve, 450));
    const values = payload as Record<string, unknown>;
    if (url === this.urls.auth.login) {
      return this.authApi.login({
        email: typeof values['email'] === 'string' ? values['email'] : '',
        password: typeof values['password'] === 'string' ? values['password'] : '',
      });
    }
    if (url === this.urls.auth.session || url === this.urls.auth.logout) {
      return this.authApi.session(
        typeof values['apiToken'] === 'string' ? values['apiToken'] : '',
        authorization,
        url === this.urls.auth.logout,
      );
    }
    return { header: { code: 404, message: 'API endpoint not found.' }, response: null };
  }
}
