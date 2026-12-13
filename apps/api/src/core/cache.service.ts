import { Global, Injectable, Module, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class CacheService implements OnModuleDestroy {
  private redis: Redis | null = null;

  constructor(config: ConfigService) {
    const url = config.get<string>('REDIS_URL') ?? 'redis://localhost:6379';
    try {
      this.redis = new Redis(url, {
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        lazyConnect: false,
        retryStrategy: (times) => Math.min(times * 500, 5000),
      });
      this.redis.on('error', () => {
        /* fail-open: cache is an optimization */
      });
    } catch {
      this.redis = null;
    }
  }

  private ready(): Redis | null {
    return this.redis && this.redis.status === 'ready' ? this.redis : null;
  }

  async version(storeId: string): Promise<number> {
    try {
      const v = await this.ready()?.get(`st:ver:${storeId}`);
      return v ? parseInt(v, 10) : 0;
    } catch {
      return 0;
    }
  }

  async wrap<T>(storeId: string, key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<T> {
    const redis = this.ready();
    if (!redis) return loader();
    const version = await this.version(storeId);
    const fullKey = `st:${storeId}:${version}:${key}`;
    try {
      const hit = await redis.get(fullKey);
      if (hit) return JSON.parse(hit) as T;
    } catch {
      /* miss */
    }
    const value = await loader();
    try {
      await redis.setex(fullKey, ttlSeconds, JSON.stringify(value));
    } catch {
      /* ignore */
    }
    return value;
  }

  async invalidate(storeId: string): Promise<void> {
    try {
      await this.ready()?.incr(`st:ver:${storeId}`);
    } catch {
      /* ignore */
    }
  }

  async incrVisit(storeId: string): Promise<void> {
    try {
      const date = new Date().toISOString().slice(0, 10);
      const key = `st:visits:${storeId}:${date}`;
      const redis = this.ready();
      if (!redis) return;
      await redis.incr(key);
      await redis.expire(key, 60 * 60 * 24 * 45);
    } catch {
      /* ignore */
    }
  }

  async visitsInRange(storeId: string, days: number): Promise<number> {
    const redis = this.ready();
    if (!redis) return 0;
    try {
      const keys: string[] = [];
      for (let i = 0; i < days; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        keys.push(`st:visits:${storeId}:${d.toISOString().slice(0, 10)}`);
      }
      const values = await redis.mget(keys);
      return values.reduce((sum, v) => sum + (v ? parseInt(v, 10) : 0), 0);
    } catch {
      return 0;
    }
  }

  async onModuleDestroy() {
    try {
      await this.redis?.quit();
    } catch {
      /* ignore */
    }
  }
}

@Global()
@Module({ providers: [CacheService], exports: [CacheService] })
export class CacheModule {}
