# VisionariesAI — Deployed Web Authentication, Mock Preview & API Configuration Report

**Report Date:** December 5, 2026  
**Project:** `D:\projects\github-sunilkumar029\school-api-v1`  
**Deployed Web Frontend Audited:** `https://version-10--a9ef3ovn93.expo.app/auth/login`  

---

## 1. Root Cause of the Deployed Web Failure

Inspection of the live deployed JS bundle (`https://version-10--a9ef3ovn93.expo.app/_expo/static/js/web/entry-92c52073ac9c13064b81b1f45cb5aa4f.js`) and project source code identified five interacting root causes:

1. **Production bundling compiled out Mock Preview Mode (`__DEV__ === false`):**
   - `contexts/mockPreviewBootstrap.ts` and `screens/auth/LoginScreen.tsx` gated demo personas and `MockPreviewIndicator` strictly on `__DEV__ && process.env.EXPO_PUBLIC_MOCK_AUTH === 'true'`.
   - Any exported/deployed Expo Web build (`npx expo export` / `eas deploy`) sets `__DEV__ = false`, causing Metro to strip `Explore Demo Access` and all 7 persona selectors, and disabling mock auth fallbacks.
2. **Hardcoded unconfigurable pre-login lookup URL (`default.dev.sms.visionariesai.com`):**
   - With `__DEV__` false, `api/auth.ts` (`validateEmail`) and `screens/auth/LoginScreen.tsx` (`handleLogin`) fell back unconditionally to `https://default.dev.sms.visionariesai.com/api/organisations/validate-email/`.
   - Live DNS and HTTPS probes showed both `default.dev.sms.visionariesai.com` and `vai.dev.sms.visionariesai.com` CNAME to CloudFront (`d14afgv4454wry.cloudfront.net`) serving a static Amazon S3 HTML error shell (`OMS Organisation Management System`), while `/api/organisations/validate-email/` and `/api/` timed out over HTTPS (`OPTIONS` and `POST` timed out after 8000ms), triggering browser network/CORS preflight failures (`net::ERR_NAME_NOT_RESOLVED` / `TypeError: Failed to fetch`).
3. **Mock backend production lockout & payload/packaging gaps:**
   - `mock-backend/auth-preview/mock-auth.controller.js` (`ensureDevMode`) returned `403 Forbidden` whenever `NODE_ENV === 'production'`, which blocks hosted PaaS deployments (Render/Railway/Fly.io/Cloud Run) where `NODE_ENV=production` is default.
   - `mock-backend/server.js` used `app.options(/(.*)/, cors())` without the `corsOptions` object and allowed unrestricted `origin: true` reflection with `credentials: true`.
   - `mock-backend/auth-preview/mock-auth.controller.js` (`handleSwitchPersona`) read camelCase `personaId` instead of snake_case `persona_id` sent by `mockPreviewBootstrap.ts` and hardcoded non-admin user IDs as `2` instead of `10, 11, 12, 14, 15, 16`.
   - `mock-backend/` had no standalone `package.json` (previously relying on Expo's hoisted `express` and `cors` in root `node_modules`).
4. **Static-export protected-route flash, hydration mismatch, and logout redirect:**
   - `app/_layout.tsx` (`RootNavigator`) allowed `UsersScreen` and `app/index.tsx` to mount briefly while `AuthContext.isLoading === true`, causing unauthenticated/unauthorized deep links (`/users`) to fire premature `403` requests and redirect via `app/index.tsx` before `<AccessDeniedScreen />` settled; additionally returning `null` in `RootLayout` while `useFonts` loaded on Web triggered React hydration error `#418`.
   - `contexts/AuthContext.tsx` `logout()` routed to `/splash`, which sent manual sign-in sessions to `/onboarding` when `hasSeenOnboarding` was unset.

---

## 2. Correct API URL and Tenant Configuration

### Legacy Hostname Findings (`default.dev.sms.visionariesai.com` vs `vai.dev.sms.visionariesai.com`)
- **DNS Verification:** Both hostnames resolve via CNAME to CloudFront `d14afgv4454wry.cloudfront.net` (`18.161.229.*`, `54.240.162.*`).
- **HTTP/HTTPS Verification (`curl.exe`):**
  - `GET /` on both domains returns HTTP `200` with `Server: AmazonS3`, `X-Cache: Error from cloudfront`, and `<title>OMS Organisation Management System</title>`.
  - `OPTIONS` and `POST` on `/api/organisations/validate-email/` on both domains **time out** after `8000ms` (0 bytes received). Neither domain currently hosts a reachable VisionariesAI School System backend API.

### Centralized Configuration (`api/appConfig.ts`)
Created [appConfig.ts](file:///d:/projects/github-sunilkumar029/school-api-v1/api/appConfig.ts) and wired it into [auth.ts](file:///d:/projects/github-sunilkumar029/school-api-v1/api/auth.ts), [apiService.ts](file:///d:/projects/github-sunilkumar029/school-api-v1/api/apiService.ts), [AuthContext.tsx](file:///d:/projects/github-sunilkumar029/school-api-v1/contexts/AuthContext.tsx), [mockPreviewBootstrap.ts](file:///d:/projects/github-sunilkumar029/school-api-v1/contexts/mockPreviewBootstrap.ts), [LoginScreen.tsx](file:///d:/projects/github-sunilkumar029/school-api-v1/screens/auth/LoginScreen.tsx), and [OrganisationEmailScreen.tsx](file:///d:/projects/github-sunilkumar029/school-api-v1/screens/auth/OrganisationEmailScreen.tsx):
- `getTenantLookupBaseUrl()`: Resolves `EXPO_PUBLIC_TENANT_LOOKUP_URL || EXPO_PUBLIC_API_BASE_URL || https://default.dev.sms.visionariesai.com` in production/staging, or the active demo/local mock API URL in demo/mock mode.
- `getFallbackApiBaseUrl()`: Resolves `EXPO_PUBLIC_API_BASE_URL || https://vai.dev.sms.visionariesai.com` in production/staging, or the active demo/local mock API URL in demo/mock mode.
- `normalizeBaseUrl()`: Safely handles bare domains (`example.com` → `https://example.com`), `localhost`/`127.0.0.1`, and already-prefixed `http(s)://` URLs returned by `/api/organisations/validate-email/`.
- Added `EXPO_PUBLIC_DEMO_API_URL` and dynamic `resolveRequestBaseUrl(req)` + `PUBLIC_DEMO_API_URL` support in [auth.controller.js](file:///d:/projects/github-sunilkumar029/school-api-v1/mock-backend/controllers/auth.controller.js), plus full 7-persona matching (`id` `1, 10, 11, 12, 14, 15, 16`) in `POST /api/get-token/` and `POST /api/mock-auth/switch-persona/`.

---

## 3. Demo vs. Production Configuration Separation

| Setting / Behavior | Production (`EXPO_PUBLIC_APP_ENV=production`) | Public Hosted Demo (`EXPO_PUBLIC_APP_ENV=demo`) | Local Dev Mock (`__DEV__ === true`) |
| :--- | :--- | :--- | :--- |
| Activation Guard | `isMockPreviewEnabled()` → `false` | Requires **all 3** flags (`EXPO_PUBLIC_APP_ENV=demo` + `EXPO_PUBLIC_DEMO_MODE=true` + `EXPO_PUBLIC_MOCK_AUTH=true`) + non-prod `EXPO_PUBLIC_DEMO_API_URL` | `__DEV__ && EXPO_PUBLIC_MOCK_AUTH=true` |
| Prod Host Safety Guard | Uses real `EXPO_PUBLIC_TENANT_LOOKUP_URL` / `EXPO_PUBLIC_API_BASE_URL` | `isProductionSmsHost()` rejects any `EXPO_PUBLIC_DEMO_API_URL` containing `.sms.visionariesai.com` | Local/LAN mock URL only |
| Demo Persona Selector & Pill | Completely hidden (0 demo UI) | Enabled with all 7 personas | Enabled with all 7 personas |
| Backend Mock Auth Guard | `NODE_ENV=production` without `ALLOW_PUBLIC_DEMO_MODE=true` → `403` | `ALLOW_PUBLIC_DEMO_MODE=true` enables `/api/mock-auth/*` (unless `PRODUCTION_DB_URL` or `DJANGO_SECRET_KEY` is present → `403`) | Enabled locally |
| Templates & EAS Profiles | [.env.production.example](file:///d:/projects/github-sunilkumar029/school-api-v1/.env.production.example), `eas.json` `"production"` | [.env.demo.example](file:///d:/projects/github-sunilkumar029/school-api-v1/.env.demo.example), `eas.json` `"demo"` | [.env.example](file:///d:/projects/github-sunilkumar029/school-api-v1/.env.example) |

---

## 4. Mock Backend Deployment Readiness

Added standalone deployment manifests and hardened [server.js](file:///d:/projects/github-sunilkumar029/school-api-v1/mock-backend/server.js):
- **Standalone Dependencies:** Added [mock-backend/package.json](file:///d:/projects/github-sunilkumar029/school-api-v1/mock-backend/package.json) (`express ^5.1.0`, `cors ^2.8.5`, Node `>=18.0.0`).
- **Container & PaaS Support:** Added [mock-backend/Dockerfile](file:///d:/projects/github-sunilkumar029/school-api-v1/mock-backend/Dockerfile) (`PORT=8000`, `HOST=0.0.0.0`, `/health` check), [mock-backend/render.yaml](file:///d:/projects/github-sunilkumar029/school-api-v1/mock-backend/render.yaml), and [mock-backend/.env.demo.example](file:///d:/projects/github-sunilkumar029/school-api-v1/mock-backend/.env.demo.example).
- **Proxy & CORS Hardening:** Enabled `app.set('trust proxy', 1)` and applied explicit allowlist `corsOptions` (`credentials: true`, `optionsSuccessStatus: 204`) to both `app.use(cors(corsOptions))` and `app.options(/(.*)/, cors(corsOptions))`, allowing `https://version-10--a9ef3ovn93.expo.app` and `CORS_ALLOWED_ORIGINS` without wildcard `*`.
- **Persistence Note:** The Express mock server stores demo state in memory per process (`mock-backend/data/` seed objects reset on container restart/redeploy), keeping public demo usage isolated and self-healing without a database.

---

## 5. CORS, Static Bundle & Live Verification Results

### Executed & Verified Locally Against Exported Static Builds
1. **Production Web Static Export (`dist/`):**
   - Command: `NODE_ENV=production EXPO_PUBLIC_APP_ENV=production EXPO_PUBLIC_DEMO_MODE=false EXPO_PUBLIC_MOCK_AUTH=false npx expo export --platform web --output-dir dist --clear` → Exit `0` (`3.02 MB` JS bundle, `99` static routes; `/auth/login` static HTML `35.8 kB`).
   - Headless Chromium (`http://127.0.0.1:8098`): Confirmed Sign In renders cleanly, `Explore Demo Access` and all 7 persona cards are hidden, and unauthenticated direct navigation to `/users` displays Access Restricted (`blocksUnauthUsers: true`, 0 page errors).
2. **Public Demo Web Static Export (`dist-demo/`, `__DEV__ === false`) + Cross-Origin Mock Backend (`http://127.0.0.1:8000` with `NODE_ENV=production`, `ALLOW_PUBLIC_DEMO_MODE=true`):**
   - Exported with `EXPO_PUBLIC_APP_ENV=demo`, `EXPO_PUBLIC_DEMO_MODE=true`, `EXPO_PUBLIC_MOCK_AUTH=true`, `EXPO_PUBLIC_DEMO_API_URL=http://127.0.0.1:8000` → Exit `0` (`/auth/login` static HTML `52.6 kB` with 7 persona cards).
   - Headless Chromium (`http://127.0.0.1:8099` → cross-origin CORS → `http://127.0.0.1:8000`):
     - All 7 demo personas visible on `/auth/login` (`shows7Personas: true`).
     - Selecting Teacher (`Priya Sharma`) authenticates cleanly (`user_data.id === 12`, `base_url === 'http://127.0.0.1:8000'`, landed on `/academics/staff-timetable`).
     - Refreshing (`/academics/staff-timetable` reload) preserves authenticated session (`notRedirectedToLogin: true`, `hasContent: true`).
     - Direct unauthorized navigation by Teacher to `/users` stays blocked with `<AccessDeniedScreen />` (`"Access Restricted"`, `unauthorizedBlocked: true`).
     - Admin login loads Dashboard (`id === 1`, `hasDashboard: true`) and direct navigation to `/finance/student-fee-list` works (`adminFeeDirectNav: true`).
     - Manual Sign In form (`admin@visionariesai.com`) resolves via cross-origin `POST /api/organisations/validate-email/` + `POST /api/get-token/` (`userId: 1`, `tokenPresent: true`).
     - Logout via Settings clears `auth_token` and lands cleanly on `/auth/login` (`tokenCleared: true`, `finalUrl: 'http://127.0.0.1:8099/auth/login'`).
     - **Zero** browser `pageerror` exceptions (including resolved Web hydration `#418`).
3. **Public Deployed Origin & Backend (`https://version-10--a9ef3ovn93.expo.app`):**
   - `https://version-10--a9ef3ovn93.expo.app/auth/login` returns HTTP `200` (still serving the earlier static bundle until re-exported/redeployed with the demo env vars).
   - No hosted mock backend is currently deployed at a public HTTPS URL from this workstation, so live public internet verification against a remote PaaS URL has **not** yet occurred.

---

## 6. Automated Regression Check Results (Post-Final Edit)

| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript | `npx tsc --noEmit` | ✅ Passed | Exit `0`, 0 errors |
| Jest Unit & Deployment Suite | `npm test -- --watchAll=false --no-color` | ✅ Passed | `11/11` suites passed, `79/79` tests passed (includes 5 new tests in `__tests__/deployment-config.test.ts` covering prod/demo flags, CORS preflight/allowlist, and 7-persona guards) |
| Mock Backend Endpoints | `npm run mock:test` | ✅ Passed | `229/229` passed |
| Mock Auth Lifecycle | `node mock-backend/test-auth-preview.js` | ✅ Passed | `17/17` passed |
| Screen Audit | `node mock-backend/test-route-audit.js` | ✅ Passed | `83/83` screens passed |
| ESLint | `npm run lint` | ✅ Passed | Exit `0`, `0` errors (`180` pre-existing warnings) |

---

## 7. Required Hosting Environment Variables

### A. Hosted Mock Backend (`mock-backend/` on Render / Railway / Fly.io / Docker)
- `NODE_ENV=production`
- `PORT=8000` (or platform-injected `PORT`)
- `HOST=0.0.0.0`
- `ALLOW_PUBLIC_DEMO_MODE=true`
- `CORS_ALLOWED_ORIGINS=https://version-10--a9ef3ovn93.expo.app` (comma-separated if multiple demo preview URLs)
- `PUBLIC_DEMO_API_URL=https://<your-hosted-mock-backend>` (optional override returned by `/api/organisations/validate-email/`)

### B. Public Demo Expo Web Build (for Expo Hosting / CDN)
- `NODE_ENV=production`
- `EXPO_PUBLIC_APP_ENV=demo`
- `EXPO_PUBLIC_DEMO_MODE=true`
- `EXPO_PUBLIC_MOCK_AUTH=true`
- `EXPO_PUBLIC_MOCK_PREVIEW_MODE=selector`
- `EXPO_PUBLIC_DEMO_API_URL=https://<your-hosted-mock-backend>`

### C. Production Expo Web / Native Build (Real Tenant Backend)
- `NODE_ENV=production`
- `EXPO_PUBLIC_APP_ENV=production`
- `EXPO_PUBLIC_DEMO_MODE=false`
- `EXPO_PUBLIC_MOCK_AUTH=false`
- `EXPO_PUBLIC_TENANT_LOOKUP_URL=https://<your-live-tenant-lookup-api>`
- `EXPO_PUBLIC_API_BASE_URL=https://<your-live-default-tenant-api>`

---

## 8. Remaining Deployment Steps (User Actions Required)

1. **Deploy `mock-backend/` to a public HTTPS host** (e.g., Render using [mock-backend/render.yaml](file:///d:/projects/github-sunilkumar029/school-api-v1/mock-backend/render.yaml) or any container host using [mock-backend/Dockerfile](file:///d:/projects/github-sunilkumar029/school-api-v1/mock-backend/Dockerfile)) with the environment variables from Section 7A, and note the live HTTPS URL (for example, `https://visionariesai-demo-mock-api.onrender.com`).
2. **Verify the hosted mock backend independently** before updating the frontend:
   - `curl -i https://<your-hosted-mock-backend>/health` (expect HTTP `200`, `"mode": "PUBLIC_DEMO"`, `"public_demo_mode": true`).
   - `curl -i -X OPTIONS -H "Origin: https://version-10--a9ef3ovn93.expo.app" -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: content-type,authorization" https://<your-hosted-mock-backend>/api/organisations/validate-email/` (expect `204` and `Access-Control-Allow-Origin: https://version-10--a9ef3ovn93.expo.app`).
3. **Re-export and redeploy the Demo Web frontend** to `https://version-10--a9ef3ovn93.expo.app` using the Section 7B environment variables (`EXPO_PUBLIC_DEMO_API_URL=https://<your-hosted-mock-backend>`), e.g.:
   ```powershell
   $env:NODE_ENV='production'
   $env:EXPO_PUBLIC_APP_ENV='demo'
   $env:EXPO_PUBLIC_DEMO_MODE='true'
   $env:EXPO_PUBLIC_MOCK_AUTH='true'
   $env:EXPO_PUBLIC_MOCK_PREVIEW_MODE='selector'
   $env:EXPO_PUBLIC_DEMO_API_URL='https://<your-hosted-mock-backend>'
   npx expo export --platform web --clear
   npx eas-cli deploy
   ```
4. **For true Production Web / Native releases**, deploy from `.env.production.example` (Section 7C) once your live backend domains (`default.dev.sms.visionariesai.com` / `vai.dev.sms.visionariesai.com` or updated production hostnames) have an active Django API origin configured behind CloudFront with CORS allowing your production web origin.
