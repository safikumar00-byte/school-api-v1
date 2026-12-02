/**
 * Step 9 Tests: Cross-Platform Theme Tokens, Offline Resilience, Caching & Expired Session Handling
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearOfflineCache,
  fetchWithOfflineFallback,
  getFriendlyErrorMessage,
  getNetworkSnapshot,
  isNetworkError,
  readCachedGet,
  reportNetworkFailure,
  reportNetworkSuccess,
  setOfflineCacheScope,
  subscribeNetworkStatus,
  writeCachedGet,
} from '../api/offlineCache';
import { apiService } from '../api/apiService';

describe('Step 9 — Offline Resilience, Caching & Session Expiry Handling', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearOfflineCache();
    reportNetworkSuccess();
    setOfflineCacheScope(1, 1);
  });

  test('1. Network error classification and user-friendly HTTP error messages', () => {
    expect(isNetworkError({ code: 'ERR_NETWORK', message: 'Network Error' })).toBe(true);
    expect(isNetworkError({ code: 'ECONNABORTED', message: 'timeout of 15000ms exceeded' })).toBe(true);
    expect(isNetworkError({ message: 'Failed to fetch' })).toBe(true);
    expect(isNetworkError({ response: { status: 403, data: { detail: 'Forbidden' } } })).toBe(false);
    expect(isNetworkError({ response: { status: 500 } })).toBe(false);

    expect(getFriendlyErrorMessage({ code: 'ECONNABORTED', message: 'timeout' })).toContain('timed out');
    expect(getFriendlyErrorMessage({ code: 'ERR_NETWORK', message: 'Network Error' })).toContain('No internet connection');
    expect(getFriendlyErrorMessage({ response: { status: 401 } })).toContain('session has expired');
    expect(getFriendlyErrorMessage({ response: { status: 503 } })).toContain('temporarily unavailable');
    expect(getFriendlyErrorMessage({ response: { status: 403, data: { detail: 'Role denied' } } })).toBe('Role denied');
  });

  test('2. Network status pub/sub transitions between offline and online', () => {
    const snapshots: boolean[] = [];
    const unsub = subscribeNetworkStatus((snap) => snapshots.push(snap.isOffline));

    reportNetworkFailure({ code: 'ERR_NETWORK', message: 'Network Error' });
    expect(getNetworkSnapshot().isOffline).toBe(true);
    expect(getNetworkSnapshot().lastError).toContain('No internet connection');

    reportNetworkSuccess();
    expect(getNetworkSnapshot().isOffline).toBe(false);
    expect(getNetworkSnapshot().lastError).toBeNull();
    expect(snapshots).toEqual([false, true, false]);
    unsub();
  });

  test('3. Read-only GET fallback returns scoped cached data when offline and preserves multi-tenant isolation', async () => {
    // Org 1 user fetches live events
    const org1Events = { results: [{ id: 1, title: 'Org 1 Science Expo' }] };
    const freshRes = await fetchWithOfflineFallback('events:{}', async () => org1Events);
    expect(freshRes.isCached).toBe(false);
    expect(freshRes.data).toEqual(org1Events);

    // Offline outage returns Org 1 cached data with isCached = true
    const cachedRes = await fetchWithOfflineFallback('events:{}', async () => {
      throw { code: 'ERR_NETWORK', message: 'Network Error' };
    });
    expect(cachedRes.isCached).toBe(true);
    expect(cachedRes.cachedAt).not.toBeNull();
    expect(cachedRes.data).toEqual(org1Events);

    // Switching to Org B (user 16, org 2) MUST NOT read Org 1 cached events
    setOfflineCacheScope(16, 2);
    await expect(
      fetchWithOfflineFallback('events:{}', async () => {
        throw { code: 'ERR_NETWORK', message: 'Network Error' };
      })
    ).rejects.toMatchObject({ code: 'ERR_NETWORK' });

    // Non-network server error (e.g. 500/403) does NOT silently return stale cache
    setOfflineCacheScope(1, 1);
    await expect(
      fetchWithOfflineFallback('events:{}', async () => {
        throw { response: { status: 403, data: { detail: 'Forbidden' } } };
      })
    ).rejects.toMatchObject({ response: { status: 403 } });
  });

  test('4. TTL expiration and explicit cache clear invalidate stale entries', async () => {
    await writeCachedGet('notifications:{}', { results: [{ id: 9, title: 'Saved' }] });
    const immediate = await readCachedGet('notifications:{}', 60_000);
    expect(immediate?.data).toEqual({ results: [{ id: 9, title: 'Saved' }] });

    // Expired TTL (-1ms) returns null and cleans up entry
    const expired = await readCachedGet('notifications:{}', -1);
    expect(expired).toBeNull();

    await writeCachedGet('announcements:{}', { results: [{ id: 2 }] });
    await clearOfflineCache();
    expect(await readCachedGet('announcements:{}')).toBeNull();
  });

  test('5. Axios 401 on protected endpoint clears credentials, clears offline cache, and invokes unauthorized callback', async () => {
    await AsyncStorage.multiSet([
      ['auth_token', 'expired-token-xyz'],
      ['user_data', JSON.stringify({ id: 1, email: 'admin@visionariesai.com' })],
      ['mock_persona_id', 'admin'],
    ]);
    await writeCachedGet('events:{}', { results: [{ id: 1 }] });

    const onUnauthorized = jest.fn();
    apiService.setOnUnauthorized(onUnauthorized);

    // Invoke Axios response error interceptor directly for 401
    const handlers = (apiService.api.interceptors.response as any).handlers;
    const responseInterceptor = handlers.find((h: any) => typeof h?.rejected === 'function');
    expect(responseInterceptor).toBeDefined();

    await expect(
      responseInterceptor.rejected({
        response: { status: 401, data: { detail: 'Token expired' } },
        config: { url: '/api/events/', method: 'get' },
        message: 'Request failed with status code 401',
      })
    ).rejects.toBeDefined();

    expect(await AsyncStorage.getItem('auth_token')).toBeNull();
    expect(await AsyncStorage.getItem('user_data')).toBeNull();
    expect(await readCachedGet('events:{}')).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    // Public auth endpoints (e.g. /api/get-token/) should NOT trigger unauthorized logout redirect loop
    onUnauthorized.mockClear();
    await expect(
      responseInterceptor.rejected({
        response: { status: 401, data: { detail: 'Invalid credentials' } },
        config: { url: '/api/get-token/', method: 'post' },
        message: 'Request failed with status code 401',
      })
    ).rejects.toBeDefined();
    expect(onUnauthorized).not.toHaveBeenCalled();

    apiService.setOnUnauthorized(null);
  });
});
