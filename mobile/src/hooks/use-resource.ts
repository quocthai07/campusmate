import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { getCacheNamespace, readCache, writeCache } from '@/api/cache';
import { errorMessage } from '@/api/client';

export function useResource<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<{ data?: T; loading: boolean; error?: string; cachedAt?: string }>({ loading: true });
  const [attempt, setAttempt] = useState(0);
  const currentKey = useRef(key);
  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    const scope = getCacheNamespace();
    void (async () => {
      const cache = await readCache<T>(key, scope);
      if (controller.signal.aborted) return;
      setState(old => ({ data: currentKey.current === key ? old.data ?? cache?.data : cache?.data, loading: true, cachedAt: cache?.cachedAt, error: attempt > 0 ? undefined : old.error }));
      currentKey.current = key;
      try {
        const data = await load(controller.signal);
        if (controller.signal.aborted || scope !== getCacheNamespace()) return;
        await writeCache(key, data, scope);
        setState({ data, loading: false, cachedAt: new Date().toISOString() });
      } catch (error) {
        if (!controller.signal.aborted) setState(old => ({ ...old, loading: false, error: errorMessage(error) }));
      }
    })();
    return () => controller.abort();
  }, [key, load, attempt]));
  return { ...state, reload: useCallback(() => setAttempt(value => value + 1), []) };
}
