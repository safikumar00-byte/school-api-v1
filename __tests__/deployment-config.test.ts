/**
 * Deployment Architecture, Demo vs Production Isolation & CORS Verification Tests
 */

import http from 'http';
import {
  getAppEnvironment,
  getConfiguredDemoApiUrl,
  getFallbackApiBaseUrl,
  getTenantLookupBaseUrl,
  isDemoOrMockAuthEnabled,
  isHostedDemoModeEnabled,
  isLocalDevMockEnabled,
  normalizeBaseUrl,
} from '../api/appConfig';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const mockApp = require('../mock-backend/server');

function httpRequest(
  port: number,
  options: {
    method?: string;
    path: string;
    headers?: Record<string, string>;
    body?: any;
  }
): Promise<{ status: number; headers: http.IncomingHttpHeaders; data: any }> {
  return new Promise((resolve, reject) => {
    const payload = options.body ? JSON.stringify(options.body) : null;
    const headers: Record<string, string> = { ...(options.headers || {}) };
    if (payload) {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      headers['Content-Length'] = String(Buffer.byteLength(payload));
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: options.path,
        method: options.method || 'GET',
        headers,
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let parsed: any = raw;
          try {
            if (raw) parsed = JSON.parse(raw);
          } catch {
            // Keep string response
          }
          resolve({ status: res.statusCode || 0, headers: res.headers, data: parsed });
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('Deployment Architecture — Production vs Demo Isolation & CORS', () => {
  const ORIGINAL_ENV = { ...process.env };
  const ORIGINAL_DEV = (global as any).__DEV__;
  let server: http.Server;
  let port = 0;

  beforeAll((done) => {
    server = mockApp.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      port = typeof addr === 'object' && addr ? addr.port : 0;
      done();
    });
  });

  afterAll((done) => {
    server.close(() => done());
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    (global as any).__DEV__ = ORIGINAL_DEV;
  });

  test('1. Production build disables mock/demo auth even if stale local mock flags exist', () => {
    (global as any).__DEV__ = false;
    process.env.EXPO_PUBLIC_APP_ENV = 'production';
    process.env.EXPO_PUBLIC_MOCK_AUTH = 'true'; // Accidentally left over
    delete process.env.EXPO_PUBLIC_DEMO_MODE;
    delete process.env.EXPO_PUBLIC_DEMO_API_URL;
    delete process.env.EXPO_PUBLIC_API_BASE_URL;
    delete process.env.EXPO_PUBLIC_TENANT_LOOKUP_URL;

    expect(isLocalDevMockEnabled()).toBe(false);
    expect(isHostedDemoModeEnabled()).toBe(false);
    expect(isDemoOrMockAuthEnabled()).toBe(false);
    expect(getAppEnvironment()).toBe('production');
    expect(getTenantLookupBaseUrl()).toBe('https://default.dev.sms.visionariesai.com');
    expect(getFallbackApiBaseUrl()).toBe('https://vai.dev.sms.visionariesai.com');
  });

  test('2. Hosted public demo mode requires explicit triple opt-in + non-production API URL', () => {
    (global as any).__DEV__ = false;
    process.env.EXPO_PUBLIC_APP_ENV = 'demo';
    process.env.EXPO_PUBLIC_DEMO_MODE = 'true';
    process.env.EXPO_PUBLIC_MOCK_AUTH = 'true';
    process.env.EXPO_PUBLIC_DEMO_API_URL = 'https://visionariesai-demo-api.onrender.com/';

    expect(isLocalDevMockEnabled()).toBe(false);
    expect(isHostedDemoModeEnabled()).toBe(true);
    expect(isDemoOrMockAuthEnabled()).toBe(true);
    expect(getAppEnvironment()).toBe('demo');
    expect(getConfiguredDemoApiUrl()).toBe('https://visionariesai-demo-api.onrender.com');
    expect(getTenantLookupBaseUrl()).toBe('https://visionariesai-demo-api.onrender.com');
    expect(getFallbackApiBaseUrl()).toBe('https://visionariesai-demo-api.onrender.com');

    // Guard against accidentally pointing demo mode at production *.sms.visionariesai.com
    process.env.EXPO_PUBLIC_DEMO_API_URL = 'https://vai.dev.sms.visionariesai.com';
    expect(getConfiguredDemoApiUrl()).toBe('');
    expect(isHostedDemoModeEnabled()).toBe(false);
  });

  test('3. URL normalization handles bare hosts, http localhost, and trailing slashes', () => {
    expect(normalizeBaseUrl('vai.dev.sms.visionariesai.com/')).toBe('https://vai.dev.sms.visionariesai.com');
    expect(normalizeBaseUrl('https://api.example.com///')).toBe('https://api.example.com');
    expect(normalizeBaseUrl('localhost:8000')).toBe('http://localhost:8000');
    expect(normalizeBaseUrl('')).toBe('');
  });

  test('4. Mock backend enforces explicit CORS allowlist & handles OPTIONS preflight with credentials', async () => {
    const expoOrigin = 'https://version-10--a9ef3ovn93.expo.app';
    const preflight = await httpRequest(port, {
      method: 'OPTIONS',
      path: '/api/organisations/validate-email/',
      headers: {
        Origin: expoOrigin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type, Authorization',
      },
    });

    expect([200, 204]).toContain(preflight.status);
    expect(preflight.headers['access-control-allow-origin']).toBe(expoOrigin);
    expect(preflight.headers['access-control-allow-credentials']).toBe('true');

    const postRes = await httpRequest(port, {
      method: 'POST',
      path: '/api/organisations/validate-email/',
      headers: { Origin: expoOrigin },
      body: { email: 'admin@visionariesai.com' },
    });

    expect(postRes.status).toBe(200);
    expect(postRes.headers['access-control-allow-origin']).toBe(expoOrigin);
    expect(postRes.headers['access-control-allow-credentials']).toBe('true');
    expect(postRes.data.url).toContain(`127.0.0.1:${port}`);

    // Disallowed third-party origin must not receive ACAO header
    const blocked = await httpRequest(port, {
      method: 'OPTIONS',
      path: '/api/organisations/validate-email/',
      headers: {
        Origin: 'https://unauthorized.attacker.invalid',
        'Access-Control-Request-Method': 'POST',
      },
    });
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('5. Hosted demo mode vs production safeguards & 7-persona user ID parity on mock backend', async () => {
    const mutableEnv = process.env as Record<string, string | undefined>;
    // NODE_ENV=production without ALLOW_PUBLIC_DEMO_MODE=true must strictly block mock auth
    mutableEnv.NODE_ENV = 'production';
    delete mutableEnv.ALLOW_PUBLIC_DEMO_MODE;
    const blockedProd = await httpRequest(port, {
      method: 'POST',
      path: '/api/mock-auth/session/',
      body: {},
    });
    expect(blockedProd.status).toBe(403);

    // Enabling explicit ALLOW_PUBLIC_DEMO_MODE allows hosted demo persona switching
    mutableEnv.ALLOW_PUBLIC_DEMO_MODE = 'true';
    const switchRes = await httpRequest(port, {
      method: 'POST',
      path: '/api/mock-auth/switch-persona/',
      body: { persona_id: 'teacher' },
    });
    expect(switchRes.status).toBe(200);
    expect(switchRes.data.session?.user?.id).toBe(12);
    expect(switchRes.data.session?.token).toBe('mock-token-teacher-Sharma-2026');

    const health = await httpRequest(port, { method: 'GET', path: '/health' });
    expect(health.status).toBe(200);
    expect(health.data.mode).toBe('PUBLIC_DEMO');
    expect(health.data.mock_auth.public_demo_mode).toBe(true);

    // Presence of production DB marker always forces 403 even with ALLOW_PUBLIC_DEMO_MODE
    mutableEnv.PRODUCTION_DB_URL = 'postgres://prod-marker';
    const refusedWithProdSecret = await httpRequest(port, {
      method: 'POST',
      path: '/api/mock-auth/switch-persona/',
      body: { persona_id: 'admin' },
    });
    expect(refusedWithProdSecret.status).toBe(403);
    delete mutableEnv.PRODUCTION_DB_URL;

    // Manual /api/get-token/ preserves exact IDs across personas
    const loginRes = await httpRequest(port, {
      method: 'POST',
      path: '/api/get-token/',
      body: { username: 'admin@school-b.org', password: 'demo' },
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.data.user_id).toBe(16);
    expect(loginRes.data.role).toBe('Admin');
    expect(loginRes.data.organization?.id).toBe(2);
  });
});
