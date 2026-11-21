import { IStorageService } from '../types/os.types';

export class StorageService implements IStorageService {
  private readonly prefix: string;

  constructor(namespace = 'os', version = 'v1') {
    this.prefix = `${namespace}:${version}:`;
  }

  private getKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  public get<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    try {
      const raw = localStorage.getItem(this.getKey(key));
      if (raw === null) return fallback;
      return JSON.parse(raw) as T;
    } catch (e) {
      console.warn(`[StorageService] Failed to read key: ${key}`, e);
      return fallback;
    }
  }

  public set<T>(key: string, value: T): boolean {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(this.getKey(key), serialized);
      return true;
    } catch (e) {
      if (e instanceof DOMException && (e.name === 'QuotaExceededError' || (e as any).code === 22)) {
        console.warn(`[StorageService] LocalStorage quota exceeded. Evicting editor drafts.`);
        this.evictCache();
        try {
          localStorage.setItem(this.getKey(key), JSON.stringify(value));
          return true;
        } catch (inner) {
          console.error(`[StorageService] Retry set failed after eviction.`, inner);
          return false;
        }
      }
      console.error(`[StorageService] Write failure for key: ${key}`, e);
      return false;
    }
  }

  public remove(key: string): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      localStorage.removeItem(this.getKey(key));
    } catch (e) {
      console.warn(`[StorageService] Remove failed for key: ${key}`, e);
    }
  }

  public clearNamespace(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(this.prefix)) {
          keysToRemove.push(k);
        }
      }
      for (const k of keysToRemove) {
        localStorage.removeItem(k);
      }
    } catch (e) {
      console.error('[StorageService] Error clearing namespace', e);
    }
  }

  private evictCache(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const draftPrefix = `${this.prefix}editor:`;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(draftPrefix)) {
          localStorage.removeItem(k);
        }
      }
    } catch (e) {
      console.error('[StorageService] Cache eviction error', e);
    }
  }
}

