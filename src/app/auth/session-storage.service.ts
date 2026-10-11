import { Injectable } from '@angular/core';
import { EncryptedStorageService } from '../common/storage/encrypted-storage.service';
import { AuthSession } from './auth.types';

@Injectable({ providedIn: 'root' })
export class SessionStorageService {
  readonly key = 'masterData';

  constructor(private readonly storage: EncryptedStorageService) {}

  async read(): Promise<AuthSession | null> {
    const session = await this.storage.read<AuthSession>(this.key);
    if (session === null) return null;
    if (session.storageVersion !== 1 || typeof session.apiToken !== 'string' || !session.apiToken || typeof session.headerToken !== 'string' || !session.headerToken || typeof session.user?.id !== 'string' || typeof session.user?.name !== 'string' || typeof session.user?.email !== 'string') {
      throw new Error('Saved session data is invalid. Please sign in again.');
    }
    return session;
  }

  save(session: AuthSession): Promise<void> {
    return this.storage.write(this.key, session);
  }

  clear(): void {
    this.storage.remove(this.key);
  }
}
