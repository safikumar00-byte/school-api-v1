/**
 * Automated Verification Suite for Mock Preview Authentication Lifecycle
 * Tests Section 11 requirements:
 * 1. Session initialization & token generation
 * 2. Predefined mock administrator profile schema
 * 3. Module permissions & user roles
 * 4. Token acceptance by auth middleware across core & extended endpoints
 * 5. Environment config & platform URL resolution
 * 6. Logout & session invalidation
 * 7. Session reinitialization
 * 8. Missing token, invalid token & security guards
 * 9. Production isolation safeguard
 */

const http = require('http');
const app = require('./server');
const { mockAdminUser } = require('./auth-preview/mock-user');
const { previewConfig } = require('./auth-preview/preview-config');

const TEST_PORT = 8994;
let server;

function makeRequest({ method, path, body = null, headers = {} }) {
  return new Promise((resolve) => {
    const postData = body ? JSON.stringify(body) : '';
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...headers,
    };
    if (postData) reqHeaders['Content-Length'] = Buffer.byteLength(postData);

    const options = {
      hostname: '127.0.0.1',
      port: TEST_PORT,
      path,
      method,
      headers: reqHeaders,
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try {
          if (data) json = JSON.parse(data);
        } catch {
          json = data;
        }
        resolve({
          statusCode: res.statusCode,
          data: json,
        });
      });
    });

    req.on('error', (e) => resolve({ statusCode: 599, error: e.message }));
    if (postData) req.write(postData);
    req.end();
  });
}

async function runAuthPreviewTests() {
  server = app.listen(TEST_PORT, async () => {
    console.log(`\n=============================================================`);
    console.log(`  MOCK PREVIEW AUTHENTICATION - FULL LIFECYCLE TEST SUITE    `);
    console.log(`  Running on port ${TEST_PORT}                               `);
    console.log(`=============================================================\n`);

    let passed = 0;
    let failed = 0;

    function assert(testName, condition, details = '') {
      if (condition) {
        passed++;
        console.log(`  ✅ PASS: ${testName}`);
      } else {
        failed++;
        console.error(`  ❌ FAIL: ${testName} - ${details}`);
      }
    }

    // 1. Session Initialization
    console.log('\n--- 1. Session Initialization & Bootstrap ---');
    const initRes = await makeRequest({
      method: 'POST',
      path: '/api/mock-auth/session/',
      body: { baseUrl: 'http://localhost:8000' },
    });
    assert(
      'POST /api/mock-auth/session/ returns 200 OK',
      initRes.statusCode === 200,
      `Got ${initRes.statusCode}`
    );
    assert(
      'Session contains deterministic preview token',
      initRes.data?.token === previewConfig.defaultToken,
      `Expected ${previewConfig.defaultToken}, got ${initRes.data?.token}`
    );
    assert(
      'Session returns predefined administrator profile',
      initRes.data?.user?.email === 'admin@mock.local' &&
      initRes.data?.user?.username === 'demo-admin' &&
      initRes.data?.user?.role === 'Admin' &&
      initRes.data?.user?.is_superuser === true,
      `User profile: ${JSON.stringify(initRes.data?.user)}`
    );
    assert(
      'Session contains organization context',
      initRes.data?.organization?.name === 'VisionariesAI Demo School',
      `Org name: ${initRes.data?.organization?.name}`
    );
    assert(
      'Session contains full module permissions',
      initRes.data?.permissions?.dashboard?.view === true &&
      initRes.data?.permissions?.finance?.approve === true &&
      initRes.data?.permissions?.exams?.create === true,
      `Permissions: ${JSON.stringify(initRes.data?.permissions)}`
    );

    // 2. Active Session Inspection
    console.log('\n--- 2. Active Session Inspection ---');
    const getSessionRes = await makeRequest({
      method: 'GET',
      path: '/api/mock-auth/session/',
    });
    assert(
      'GET /api/mock-auth/session/ returns active session',
      getSessionRes.statusCode === 200 && getSessionRes.data?.token === previewConfig.defaultToken,
      `Got ${getSessionRes.statusCode}`
    );

    // 3. Environment Config & Platform URLs
    console.log('\n--- 3. Preview Configuration & Platform URLs ---');
    const configRes = await makeRequest({
      method: 'GET',
      path: '/api/mock-auth/config/',
    });
    assert(
      'GET /api/mock-auth/config/ returns platform URLs',
      configRes.statusCode === 200 &&
      configRes.data?.urls?.web === 'http://localhost:8000' &&
      configRes.data?.urls?.androidEmulator === 'http://10.0.2.2:8000' &&
      !!configRes.data?.urls?.physicalDevice,
      `Config urls: ${JSON.stringify(configRes.data?.urls)}`
    );

    // 4. Token Acceptance by Auth Middleware across Core Endpoints
    console.log('\n--- 4. Token Acceptance by Middleware ---');
    const headRes = await makeRequest({
      method: 'HEAD',
      path: '/api/academic-years/',
      headers: { Authorization: `Token ${previewConfig.defaultToken}` },
    });
    assert(
      'HEAD /api/academic-years/ with preview token -> 200 OK (AuthContext token verification)',
      headRes.statusCode === 200,
      `Got ${headRes.statusCode}`
    );

    const getAcademicRes = await makeRequest({
      method: 'GET',
      path: '/api/academic-years/',
      headers: { Authorization: `Token ${previewConfig.defaultToken}` },
    });
    assert(
      'GET /api/academic-years/ with preview token -> 200 OK',
      getAcademicRes.statusCode === 200 && Array.isArray(getAcademicRes.data?.results),
      `Got ${getAcademicRes.statusCode}`
    );

    const getDashboardRes = await makeRequest({
      method: 'GET',
      path: '/api/attendance-dashboard/dashboard/',
      headers: { Authorization: `Token ${previewConfig.defaultToken}` },
    });
    assert(
      'GET /api/attendance-dashboard/dashboard/ with preview token -> 200 OK',
      getDashboardRes.statusCode === 200,
      `Got ${getDashboardRes.statusCode}`
    );

    // 5. Extended Screen Endpoints with Preview Token
    console.log('\n--- 5. Extended Screens Access ---');
    const walletRes = await makeRequest({
      method: 'GET',
      path: '/api/wallet/balance/',
      headers: { Authorization: `Token ${previewConfig.defaultToken}` },
    });
    assert(
      'GET /api/wallet/balance/ with preview token -> 200 OK',
      walletRes.statusCode === 200 && walletRes.data?.balance !== undefined,
      `Got ${walletRes.statusCode}`
    );

    const foodcourtRes = await makeRequest({
      method: 'GET',
      path: '/api/foodcourt/menu/',
      headers: { Authorization: `Token ${previewConfig.defaultToken}` },
    });
    assert(
      'GET /api/foodcourt/menu/ with preview token -> 200 OK',
      foodcourtRes.statusCode === 200 && Array.isArray(foodcourtRes.data?.categories),
      `Got ${foodcourtRes.statusCode}`
    );

    // 6. Logout & Session Invalidation
    console.log('\n--- 6. Logout & Session Invalidation ---');
    const logoutRes = await makeRequest({
      method: 'POST',
      path: '/api/mock-auth/logout/',
    });
    assert(
      'POST /api/mock-auth/logout/ returns 200 OK',
      logoutRes.statusCode === 200 && logoutRes.data?.is_authenticated === false,
      `Got ${logoutRes.statusCode}`
    );

    // 7. Session Re-initialization
    console.log('\n--- 7. Session Reinitialization ---');
    const reinitRes = await makeRequest({
      method: 'POST',
      path: '/api/mock-auth/session/',
      body: { baseUrl: 'http://localhost:8000' },
    });
    assert(
      'POST /api/mock-auth/session/ re-establishes session after logout',
      reinitRes.statusCode === 200 && reinitRes.data?.token === previewConfig.defaultToken,
      `Got ${reinitRes.statusCode}`
    );

    // 8. Missing & Invalid Token Verification
    console.log('\n--- 8. Missing & Invalid Token Guards ---');
    const missingTokenRes = await makeRequest({
      method: 'GET',
      path: '/api/users/999999/',
      headers: {},
    });
    assert(
      'GET /api/users/999999/ without token returns 401',
      missingTokenRes.statusCode === 401,
      `Got ${missingTokenRes.statusCode}`
    );

    const notFoundRes = await makeRequest({
      method: 'GET',
      path: '/api/users/999999/',
      headers: { Authorization: `Token ${previewConfig.defaultToken}` },
    });
    assert(
      'GET /api/users/999999/ with valid token (non-existent id) returns 404',
      notFoundRes.statusCode === 404,
      `Got ${notFoundRes.statusCode}`
    );

    // 9. Production Isolation Safeguard
    console.log('\n--- 9. Production Isolation Safeguard ---');
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const prodRejectRes = await makeRequest({
      method: 'POST',
      path: '/api/mock-auth/session/',
    });
    assert(
      'In production (NODE_ENV=production), mock auth endpoints are strictly rejected (403 Forbidden)',
      prodRejectRes.statusCode === 403,
      `Got ${prodRejectRes.statusCode}`
    );
    process.env.NODE_ENV = originalNodeEnv;

    console.log('\n=============================================================');
    console.log(`  MOCK AUTH TEST RESULTS: ${passed} PASSED | ${failed} FAILED (${passed + failed} Total)`);
    console.log('=============================================================\n');

    server.close();
    process.exit(failed > 0 ? 1 : 0);
  });
}

runAuthPreviewTests();
