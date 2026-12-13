class CacheDatabase {
  private cache = new Map<string, unknown>();
  private cacheExpire = new Map<string, number>();

  set<T>(key: string, value: T): void {
    this.cache.set(key, value);
    this.refreshExpiry(key);
  }

  refreshExpiry(key: string): void {
    const expireSeconds = Number.parseInt(process.env.API_CACHE_EXPIRE ?? '1800', 10);
    this.cacheExpire.set(key, Date.now() + expireSeconds * 1000);
  }

  isExpired(key: string): boolean {
    if (this.keyExist(key)) {
      const expireAt = this.cacheExpire.get(key);
      return expireAt === undefined || expireAt < Date.now();
    }
    return true;
  }

  keyExist(key: string): boolean {
    return this.cache.has(key);
  }

  get<T>(key: string): T | null {
    if (this.isExpired(key)) {
      this.cache.delete(key);
      this.cacheExpire.delete(key);
      return null;
    }
    return (this.cache.get(key) as T) ?? null;
  }

  clear(): void {
    this.cache = new Map();
    this.cacheExpire = new Map();
  }
}

export default new CacheDatabase();
