import { inject, Injectable } from '@angular/core';
import { AuthSession, AuthUser } from '../../app/auth/auth.types';
import { EncryptedStorageService } from '../../app/common/storage/encrypted-storage.service';
import users from '../seed-data/users.json';

export interface MockDatabase {
  users: (AuthUser & { password: string })[];
  authSessions: AuthSession[];
  storageVersion: 1;
}

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly storage = inject(EncryptedStorageService);
  private pendingWrite: Promise<unknown> = Promise.resolve();

  update<T>(operation: (database: MockDatabase) => T): Promise<T> {
    const updateDatabase = async (): Promise<T> => {
      let database = await this.storage.read<MockDatabase>('mockBackend');
      if (!database) {
        database = { users: structuredClone(users), authSessions: [], storageVersion: 1 };
      }
      if (
        database.storageVersion !== 1 ||
        !Array.isArray(database.users) ||
        !Array.isArray(database.authSessions)
      ) {
        throw new Error('Unsupported mock database. Existing data has been preserved.');
      }
      const result = operation(database);
      await this.storage.write('mockBackend', database);
      return result;
    };

    // Serialize read-modify-write operations in this tab and, where supported, across tabs.
    const run = async (): Promise<T> => {
      if (navigator.locks)
        return await navigator.locks.request('insightforge-mock-database', updateDatabase);
      return await updateDatabase();
    };
    const result = this.pendingWrite.then(run, run);
    this.pendingWrite = result.catch(() => undefined);
    return result;
  }
}
