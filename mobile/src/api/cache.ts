import { clearMaterialFiles } from './material-cache';
import { storage } from './storage';
let namespace = 'signed-out';
export function setCacheNamespace(value: string) { namespace = value; }
export function getCacheNamespace() { return namespace; }
const keyFor = (key: string, scope = namespace) => `campusmate:cache:${scope}:${key}`;
export type CachedValue<T> = { data: T; cachedAt: string };
export async function readCache<T>(key: string, scope = namespace): Promise<CachedValue<T> | undefined> {
  try { const value = await storage.getItem(keyFor(key, scope)); return value ? JSON.parse(value) as CachedValue<T> : undefined; }
  catch { return undefined; }
}
export async function writeCache<T>(key: string, data: T, scope = namespace) {
  if (scope !== namespace || scope === 'signed-out') return;
  try { await storage.setItem(keyFor(key, scope), JSON.stringify({ data, cachedAt: new Date().toISOString() })); }
  catch { /* A server save remains successful when caching fails. */ }
}
export async function clearUserCache() {
  const keys = await storage.getAllKeys();
  await Promise.all(keys.filter(key => key.startsWith('campusmate:cache:')).map(key => storage.removeItem(key)));
  clearMaterialFiles();
}
