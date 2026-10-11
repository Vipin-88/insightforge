import { Injectable } from '@angular/core';

interface EncryptedValue {
  version: 1;
  iv: number[];
  ciphertext: number[];
}

@Injectable({ providedIn: 'root' })
export class EncryptedStorageService {
  private encryptionKey?: Promise<CryptoKey>;

  async read<T>(name: string): Promise<T | null> {
    const storedValue = localStorage.getItem(name);
    if (!storedValue) return null;

    try {
      const envelope = JSON.parse(storedValue) as EncryptedValue;
      if (
        envelope.version !== 1 ||
        !Array.isArray(envelope.iv) ||
        !Array.isArray(envelope.ciphertext)
      ) {
        throw new Error('Unsupported storage format.');
      }
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(envelope.iv) },
        await this.getKey(),
        new Uint8Array(envelope.ciphertext),
      );
      return JSON.parse(new TextDecoder().decode(decrypted)) as T;
    } catch {
      throw new Error('Saved data could not be read. Please retry or restore your browser data.');
    }
  }

  async write<T>(name: string, value: T): Promise<void> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      await this.getKey(),
      new TextEncoder().encode(JSON.stringify(value)),
    );
    const envelope: EncryptedValue = {
      version: 1,
      iv: Array.from(iv),
      ciphertext: Array.from(new Uint8Array(ciphertext)),
    };
    localStorage.setItem(name, JSON.stringify(envelope));
  }

  remove(name: string): void {
    localStorage.removeItem(name);
  }

  private getKey(): Promise<CryptoKey> {
    // Demo-only key derivation: permits refresh without another storage entry.
    // A key recoverable by browser code is not a production security boundary.
    this.encryptionKey ??= crypto.subtle
      .digest('SHA-256', new TextEncoder().encode('InsightForge local demo storage v1'))
      .then((bytes) =>
        crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']),
      );
    return this.encryptionKey;
  }
}
