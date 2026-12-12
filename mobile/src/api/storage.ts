// Browser preview caches data only. Access tokens never enter browser storage.
const memory = new Map<string, string>();
export const storage = {
  async getItem(key: string): Promise<string | null> {
    try { return typeof localStorage === 'undefined' ? memory.get(key) ?? null : localStorage.getItem(key); }
    catch { return memory.get(key) ?? null; }
  },
  async setItem(key: string, value: string) {
    memory.set(key, value);
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, value); } catch { /* Session memory remains usable. */ }
  },
  async removeItem(key: string) {
    memory.delete(key);
    try { if (typeof localStorage !== 'undefined') localStorage.removeItem(key); } catch { /* Storage can be disabled by the browser. */ }
  },
  async getAllKeys(): Promise<string[]> {
    try { return [...new Set([...memory.keys(), ...(typeof localStorage === 'undefined' ? [] : Object.keys(localStorage))])]; }
    catch { return [...memory.keys()]; }
  },
};
