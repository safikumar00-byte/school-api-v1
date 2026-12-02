import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = '@vai_get_cache:';
const DEFAULT_TTL_MS = 30 * 60 * 1000; // 30 minutes

export interface NetworkSnapshot {
  isOffline: boolean;
  isReconnecting: boolean;
  lastError: string | null;
  lastCheckedAt: number | null;
}

type NetworkListener = (snapshot: NetworkSnapshot) => void;

let currentSnapshot: NetworkSnapshot = {
  isOffline: false,
  isReconnecting: false,
  lastError: null,
  lastCheckedAt: null,
};

let activeCacheScope = 'anon:org0';
const listeners = new Set<NetworkListener>();

function emitNetworkSnapshot() {
  listeners.forEach((listener) => {
    try {
      listener(currentSnapshot);
    } catch {
      // ignore subscriber failure
    }
  });
}

export function getNetworkSnapshot(): NetworkSnapshot {
  return currentSnapshot;
}

export function subscribeNetworkStatus(listener: NetworkListener): () => void {
  listeners.add(listener);
  listener(currentSnapshot);
  return () => {
    listeners.delete(listener);
  };
}

export function reportNetworkFailure(err?: any) {
  const detail = getFriendlyErrorMessage(err, 'Unable to reach the server.');
  if (!currentSnapshot.isOffline || currentSnapshot.lastError !== detail) {
    currentSnapshot = {
      isOffline: true,
      isReconnecting: false,
      lastError: detail,
      lastCheckedAt: Date.now(),
    };
    emitNetworkSnapshot();
  }
}

export function reportNetworkSuccess() {
  if (currentSnapshot.isOffline || currentSnapshot.isReconnecting || currentSnapshot.lastError) {
    currentSnapshot = {
      isOffline: false,
      isReconnecting: false,
      lastError: null,
      lastCheckedAt: Date.now(),
    };
    emitNetworkSnapshot();
  }
}

export function setNetworkReconnecting(flag: boolean) {
  currentSnapshot = {
    ...currentSnapshot,
    isReconnecting: flag,
  };
  emitNetworkSnapshot();
}

export function isNetworkError(err: any): boolean {
  if (!err) return false;
  // HTTP status response from server means network IS reachable
  if (err.response && typeof err.response.status === 'number') {
    return false;
  }
  const code = String(err.code || '').toUpperCase();
  if (code === 'ECONNABORTED' || code === 'ERR_NETWORK' || code === 'ETIMEDOUT' || code === 'ENOTFOUND') {
    return true;
  }
  const msg = String(err.message || '');
  return /network error|failed to fetch|timeout|network request failed|econnrefused/i.test(msg);
}

export function getFriendlyErrorMessage(err: any, fallback = 'Something went wrong. Please try again.'): string {
  if (!err) return fallback;
  if (isNetworkError(err)) {
    if (String(err.code || '').toUpperCase() === 'ECONNABORTED' || /timeout/i.test(String(err.message || ''))) {
      return 'Request timed out. Please check your connection and retry.';
    }
    return 'No internet connection or server unreachable.';
  }

  const status = err?.response?.status;
  const serverMsg = err?.response?.data?.detail || err?.response?.data?.message || err?.response?.data?.error;

  if (status === 401) {
    return 'Your session has expired. Please sign in again.';
  }
  if (status === 403) {
    return serverMsg || 'You do not have permission to perform this action.';
  }
  if (status === 404) {
    return serverMsg || 'Requested resource was not found.';
  }
  if (status === 409) {
    return serverMsg || 'Conflict detected. Please refresh and try again.';
  }
  if (status >= 500) {
    return 'Server is temporarily unavailable. Please try again shortly.';
  }
  if (typeof serverMsg === 'string' && serverMsg.trim()) {
    return serverMsg;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export function setOfflineCacheScope(userId?: string | number | null, orgId?: string | number | null) {
  const uid = userId !== undefined && userId !== null ? String(userId) : 'anon';
  const oid = orgId !== undefined && orgId !== null ? String(orgId) : 'org0';
  activeCacheScope = `${uid}:org${oid}`;
}

export function getOfflineCacheScope(): string {
  return activeCacheScope;
}

export async function writeCachedGet<T>(key: string, data: T): Promise<void> {
  try {
    const scopedKey = `${CACHE_PREFIX}${activeCacheScope}:${key}`;
    await AsyncStorage.setItem(
      scopedKey,
      JSON.stringify({
        cachedAt: Date.now(),
        data,
      })
    );
  } catch {
    // non-fatal storage quota error
  }
}

export async function readCachedGet<T>(
  key: string,
  ttlMs = DEFAULT_TTL_MS
): Promise<{ data: T; cachedAt: number } | null> {
  try {
    const scopedKey = `${CACHE_PREFIX}${activeCacheScope}:${key}`;
    const raw = await AsyncStorage.getItem(scopedKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.cachedAt !== 'number') return null;
    if (Date.now() - parsed.cachedAt > ttlMs) {
      await AsyncStorage.removeItem(scopedKey);
      return null;
    }
    return {
      data: parsed.data as T,
      cachedAt: parsed.cachedAt,
    };
  } catch {
    return null;
  }
}

export async function clearOfflineCache(): Promise<void> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cacheKeys = allKeys.filter((k) => k.startsWith(CACHE_PREFIX));
    if (cacheKeys.length > 0) {
      await AsyncStorage.multiRemove(cacheKeys);
    }
  } catch {
    // non-fatal
  }
}

export async function fetchWithOfflineFallback<T>(
  cacheKey: string,
  fetcher: () => Promise<T>,
  ttlMs = DEFAULT_TTL_MS
): Promise<{ data: T; isCached: boolean; cachedAt: number | null }> {
  try {
    const fresh = await fetcher();
    await writeCachedGet(cacheKey, fresh);
    return { data: fresh, isCached: false, cachedAt: null };
  } catch (err) {
    if (isNetworkError(err)) {
      const cached = await readCachedGet<T>(cacheKey, ttlMs);
      if (cached) {
        return { data: cached.data, isCached: true, cachedAt: cached.cachedAt };
      }
    }
    throw err;
  }
}
