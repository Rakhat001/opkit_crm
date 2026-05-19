import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis;

  onModuleInit() {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });

    this.client.on('connect', () => {
      console.log('Connected to Redis successfully');
    });

    this.client.on('error', (err: unknown) => {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.warn('Redis error connection failed:', message);
    });

    this.client.connect().catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.warn('Could not connect to Redis on startup:', message);
    });
  }

  async onModuleDestroy() {
    await this.client?.quit();
  }

  async get(key: string): Promise<string | null> {
    try {
      return await this.client.get(key);
    } catch (e) {
      console.error(`Redis error getting key ${key}:`, e);
      return null;
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    try {
      if (ttlSeconds) {
        await this.client.set(key, value, 'EX', ttlSeconds);
      } else {
        await this.client.set(key, value);
      }
    } catch (e) {
      console.error(`Redis error setting key ${key}:`, e);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (e) {
      console.error(`Redis error deleting key ${key}:`, e);
    }
  }
}
