import { LRUCache } from 'lru-cache';

const getTtlMs = (): number => Number.parseInt(process.env.API_CACHE_EXPIRE ?? '1800', 10) * 1000;

const cache = new LRUCache<string, string[]>({
  max: 100,
  ttl: 1800 * 1000,
});

export default {
  get(key: string): string[] | undefined {
    return cache.get(key);
  },
  set(key: string, value: string[]): void {
    cache.set(key, value, { ttl: getTtlMs() });
  },
  clear(): void {
    cache.clear();
  },
};
