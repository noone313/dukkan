import { Global, Injectable, Module } from '@nestjs/common';

interface Entry {
  value: unknown;
  expiresAt: number;
}

/**
 * Process-local LRU cache with TTL. Replaces Redis: the platform must run with
 * PostgreSQL only. Keys embed a per-store version so invalidation stays O(1)
 * (bump the version, old entries simply age out).
 */
@Injectable()
export class CacheService {
  private readonly entries = new Map<string, Entry>();
  private readonly versions = new Map<string, number>();
  private readonly visits = new Map<string, Map<string, number>>();
  private readonly maxEntries = 2000;
  private readonly maxVisitsDays = 45;

  private read(key: string): Entry | null {
    const entry = this.entries.get(key);
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      this.entries.delete(key);
      return null;
    }
    // LRU touch: re-insert so the key moves to the newest position.
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry;
  }

  private write(key: string, value: unknown, ttlSeconds: number) {
    if (this.entries.size >= this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    this.entries.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  async version(storeId: string): Promise<number> {
    return this.versions.get(storeId) ?? 0;
  }

  async wrap<T>(storeId: string, key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<T> {
    const version = this.versions.get(storeId) ?? 0;
    const fullKey = `st:${storeId}:${version}:${key}`;
    const hit = this.read(fullKey);
    if (hit) return hit.value as T;
    const value = await loader();
    this.write(fullKey, value, ttlSeconds);
    return value;
  }

  async invalidate(storeId: string): Promise<void> {
    const next = (this.versions.get(storeId) ?? 0) + 1;
    this.versions.set(storeId, next);
    // Drop entries for older versions lazily; enforce a hard cap to avoid growth.
    if (this.entries.size > this.maxEntries / 2) {
      const prefix = `st:${storeId}:`;
      for (const k of this.entries.keys()) {
        if (k.startsWith(prefix)) this.entries.delete(k);
      }
    }
  }

  async incrVisit(storeId: string): Promise<void> {
    const date = new Date().toISOString().slice(0, 10);
    const perStore = this.visits.get(storeId) ?? new Map<string, number>();
    perStore.set(date, (perStore.get(date) ?? 0) + 1);
    this.visits.set(storeId, perStore);
    if (perStore.size > this.maxVisitsDays) {
      const oldest = perStore.keys().next().value;
      if (oldest !== undefined) perStore.delete(oldest);
    }
  }

  async visitsInRange(storeId: string, days: number): Promise<number> {
    const perStore = this.visits.get(storeId);
    if (!perStore) return 0;
    let sum = 0;
    for (let i = 0; i < days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      sum += perStore.get(d.toISOString().slice(0, 10)) ?? 0;
    }
    return sum;
  }
}

@Global()
@Module({ providers: [CacheService], exports: [CacheService] })
export class CacheModule {}
