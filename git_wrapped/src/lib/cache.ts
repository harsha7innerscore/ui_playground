import { CONFIG } from "./config";

interface Entry<T> {
  value: T;
  at: number;
}

const store = new Map<string, Entry<unknown>>();

export function cacheGet<T>(key: string): { value: T; fresh: boolean } | null {
  const e = store.get(key) as Entry<T> | undefined;
  if (!e) return null;
  return { value: e.value, fresh: Date.now() - e.at < CONFIG.cacheTtlMs };
}

export function cacheSet<T>(key: string, value: T): void {
  store.set(key, { value, at: Date.now() });
}
