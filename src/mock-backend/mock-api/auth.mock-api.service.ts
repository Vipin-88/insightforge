import { inject, Injectable } from '@angular/core';
import { AuthSession, LoginCredentials } from '../../app/auth/auth.types';
import { ApiResponse } from '../../app/services/api-response.types';
import { StorageService } from '../storage/storage.service';

@Injectable({ providedIn: 'root' })
export class AuthMockApiService {
  private readonly storage = inject(StorageService);

  login(credentials: LoginCredentials): Promise<ApiResponse<AuthSession>> {
    return this.storage.update((database) => {
      const user = database.users.find(
        (candidate) =>
          candidate.email === credentials.email.trim().toLowerCase() &&
          candidate.password === credentials.password,
      );
      if (!user)
        return {
          header: { code: 401, message: 'Invalid credentials. Please try again.' },
          response: null,
        };

      const session: AuthSession = {
        user: { id: user.id, name: user.name, email: user.email },
        apiToken: crypto.randomUUID(),
        headerToken: crypto.randomUUID(),
        storageVersion: 1,
      };
      database.authSessions.push(session);
      return { header: { code: 200, message: 'Signed in successfully.' }, response: session };
    });
  }

  session(
    apiToken: string,
    authorization: string,
    logout = false,
  ): Promise<ApiResponse<AuthSession>> {
    return this.storage.update((database) => {
      const session = database.authSessions.find(
        (savedSession) =>
          savedSession.apiToken === apiToken && savedSession.headerToken === authorization,
      );
      if (!session) {
        return {
          header: { code: 401, message: 'Your session is no longer valid. Please sign in again.' },
          response: null,
        };
      }
      if (logout) {
        database.authSessions = database.authSessions.filter(
          (savedSession) => savedSession.apiToken !== apiToken,
        );
      }
      return {
        header: { code: 200, message: logout ? 'Signed out.' : 'Session restored.' },
        response: session,
      };
    });
  }
}
