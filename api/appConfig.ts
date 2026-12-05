/**
 * Runtime Environment & API URL Resolution
 *
 * Explicitly separates:
 * 1. Local Development Mock Preview (`__DEV__ === true && EXPO_PUBLIC_MOCK_AUTH === 'true'`)
 * 2. Public Hosted Demo Build (`EXPO_PUBLIC_APP_ENV === 'demo' && EXPO_PUBLIC_DEMO_MODE === 'true' && EXPO_PUBLIC_MOCK_AUTH === 'true'` + explicit demo API URL)
 * 3. Production Build (real tenant lookup + authenticated tenant backend, zero mock fallback)
 */

const PRODUCTION_TENANT_LOOKUP_DEFAULT = 'https://default.dev.sms.visionariesai.com';
const PRODUCTION_TENANT_API_DEFAULT = 'https://vai.dev.sms.visionariesai.com';

export type AppEnvironment = 'development' | 'demo' | 'staging' | 'production';

function readPublicEnv(staticVal: string | undefined, dynamicKey: string): string | undefined {
  if (typeof process !== 'undefined' && process.env?.JEST_WORKER_ID) {
    return (process.env as Record<string, string | undefined>)[dynamicKey];
  }
  return staticVal;
}

/**
 * Normalize a configured host or URL into an HTTP(S) base URL without trailing slash.
 */
export function normalizeBaseUrl(rawUrl?: string | null): string {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const isLocalHost =
    trimmed.startsWith('localhost') ||
    trimmed.startsWith('127.0.0.1') ||
    trimmed.startsWith('10.0.2.2');
  return `${isLocalHost ? 'http' : 'https'}://${trimmed}`;
}

/**
 * Determine whether a URL targets the official production/staging SMS domain.
 * Used to ensure demo mode can never point to production infrastructure.
 */
export function isProductionSmsHost(url: string): boolean {
  const normalized = url.toLowerCase();
  return normalized.includes('.sms.visionariesai.com');
}

/**
 * Explicit public demo API URL configured for standalone demo deployments.
 */
export function getConfiguredDemoApiUrl(): string {
  const explicitDemoUrl = normalizeBaseUrl(
    readPublicEnv(process.env.EXPO_PUBLIC_DEMO_API_URL, 'EXPO_PUBLIC_DEMO_API_URL') ||
      readPublicEnv(process.env.EXPO_PUBLIC_MOCK_API_URL, 'EXPO_PUBLIC_MOCK_API_URL')
  );
  if (!explicitDemoUrl || isProductionSmsHost(explicitDemoUrl)) {
    return '';
  }
  return explicitDemoUrl;
}

/**
 * True only when running locally in dev mode with EXPO_PUBLIC_MOCK_AUTH=true.
 */
export function isLocalDevMockEnabled(): boolean {
  return Boolean(__DEV__ && readPublicEnv(process.env.EXPO_PUBLIC_MOCK_AUTH, 'EXPO_PUBLIC_MOCK_AUTH') === 'true');
}

/**
 * True only for deliberate hosted public demo builds.
 * Requires ALL three opt-ins plus a non-production demo API URL so production builds cannot enable demo auth accidentally.
 */
export function isHostedDemoModeEnabled(): boolean {
  const isExplicitDemoEnv = readPublicEnv(process.env.EXPO_PUBLIC_APP_ENV, 'EXPO_PUBLIC_APP_ENV') === 'demo';
  const isDemoFlagOn = readPublicEnv(process.env.EXPO_PUBLIC_DEMO_MODE, 'EXPO_PUBLIC_DEMO_MODE') === 'true';
  const isMockAuthOn = readPublicEnv(process.env.EXPO_PUBLIC_MOCK_AUTH, 'EXPO_PUBLIC_MOCK_AUTH') === 'true';
  const demoUrl = getConfiguredDemoApiUrl();
  return Boolean(isExplicitDemoEnv && isDemoFlagOn && isMockAuthOn && demoUrl);
}

/**
 * True when either local dev mock preview or an explicit hosted demo build is active.
 */
export function isDemoOrMockAuthEnabled(): boolean {
  return isLocalDevMockEnabled() || isHostedDemoModeEnabled();
}

export function getAppEnvironment(): AppEnvironment {
  if (isHostedDemoModeEnabled()) return 'demo';
  if (readPublicEnv(process.env.EXPO_PUBLIC_APP_ENV, 'EXPO_PUBLIC_APP_ENV') === 'staging') return 'staging';
  if (__DEV__) return 'development';
  return 'production';
}

/**
 * Resolve pre-login email validation / tenant discovery base URL.
 * In demo/mock mode: targets the configured demo/local mock API URL.
 * In production/staging: targets EXPO_PUBLIC_TENANT_LOOKUP_URL, EXPO_PUBLIC_API_BASE_URL, or default lookup domain.
 */
export function getTenantLookupBaseUrl(): string {
  if (isDemoOrMockAuthEnabled()) {
    return getConfiguredDemoApiUrl() || 'http://localhost:8000';
  }
  return (
    normalizeBaseUrl(
      readPublicEnv(process.env.EXPO_PUBLIC_TENANT_LOOKUP_URL, 'EXPO_PUBLIC_TENANT_LOOKUP_URL') ||
        readPublicEnv(process.env.EXPO_PUBLIC_API_BASE_URL, 'EXPO_PUBLIC_API_BASE_URL')
    ) || PRODUCTION_TENANT_LOOKUP_DEFAULT
  );
}

/**
 * Resolve authenticated fallback API URL when AsyncStorage does not yet have a stored base_url.
 */
export function getFallbackApiBaseUrl(): string {
  if (isDemoOrMockAuthEnabled()) {
    return getConfiguredDemoApiUrl() || 'http://localhost:8000';
  }
  return (
    normalizeBaseUrl(readPublicEnv(process.env.EXPO_PUBLIC_API_BASE_URL, 'EXPO_PUBLIC_API_BASE_URL')) ||
    PRODUCTION_TENANT_API_DEFAULT
  );
}
