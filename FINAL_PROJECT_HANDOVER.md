# VisionariesAI School Management System — Final Project Handover

**Project:** VisionariesAI School System (`visionariesai-school-system`, v1.0.0)  
**Roadmap Completed:** Steps 1–10 (Full Audit through Production Web Build & Handover)  
**Handover Date:** December 2, 2026  

---

## 1. Architecture Overview
- **Framework:** Expo (`~53.0.9`) with Expo Router (`~5.0.6`), React Native (`0.79.2`), React (`19.0.0`), TypeScript (`~5.8.3`), and Metro static web bundler.
- **Configuration (`app.json`):**
  - `userInterfaceStyle: "automatic"`, `newArchEnabled: true`
  - Android package: `com.visionariesai.schoolsystem` (`versionCode: 1`)
  - iOS bundleIdentifier: `com.visionariesai.schoolsystem` (`buildNumber: "1.0.0"`, `supportsTablet: true`)
  - Web output: `static` (`bundler: "metro"`), exported to `dist/`
  - EAS Project ID: `4b4ab043-23ad-420e-a688-cfdf81bc9ac7` (`@safikumar00/visionariesai-school-system`)
- **Provider Hierarchy (`app/_layout.tsx`):**
  `ThemeProvider` → `NetworkProvider` → `ErrorBoundary` → `AuthProvider` → `GlobalFiltersProvider` → `RootNavigator` (Expo Stack + `OfflineBanner` + `MockPreviewIndicator`)
- **Core Directories:**
  - `app/`: Expo Router file-based screens (99 exported static routes; 83 feature/system screens audited across `(tabs)`, `finance/`, `academics/`, `exams/`, `tasks/`, `leave/`, `hostel/`, `inventory/`, `library/`, `my-performance/`, `auth/`, `onboarding/`, `_mock/`).
  - `api/`: `apiService.ts` (central Axios client), `auth.ts` (email validation & login), `offlineCache.ts` (scoped AsyncStorage GET cache + network listener bridge).
  - `contexts/`: `AuthContext.tsx`, `GlobalFiltersContext.tsx`, `ThemeContext.tsx`, `NetworkContext.tsx`, `mockPreviewBootstrap.ts`.
  - `hooks/`: `useApi.ts` (domain hooks for Academics, Finance, Operations, Communications, Campus Life).
  - `components/`: Shared UI primitives (`TopBar.tsx`, `SideDrawer.tsx`, `GlobalFilters.tsx`, `ModalDropdownFilter.tsx`, `InputField.tsx`, `CustomAlert.tsx`, `EmptyState.tsx`, `ErrorBoundary.tsx`, `OfflineBanner.tsx`, `AccessDeniedScreen.tsx`, `RoleRouteExplorer.tsx`, `MockPreviewIndicator.tsx`, skeleton loaders).
  - `mock-backend/`: Express 5 local preview API server (275 registered routes across 16 routers, deterministic persona/tenant middleware, offline-safe seeded stores, Puppeteer QA scripts, and CLI test suites).

---

## 2. Environment Setup & Configuration
- **Tracked Example (`.env.example`) & Local Dev (`.env.local`):**
  - `EXPO_PUBLIC_MOCK_AUTH`: `"true"` enables local preview login & role switcher in development (`__DEV__` only). Must be `"false"` or unset for production builds.
  - `EXPO_PUBLIC_MOCK_API_URL`: Local mock backend URL (`http://localhost:8000` default for web preview; override with LAN IP for device testing).
- **Security Note:** `.env*.local` and keystores (`*.jks`, `*.p8`, `*.p12`, `*.key`, `*.mobileprovision`) are gitignored via `.gitignore`. No production secrets, signing keys, or service credentials are stored in source control.

---

## 3. Authentication & Multi-Role Personas
- **Production Auth (`api/auth.ts` & `api/apiService.ts`):**
  - Validates school email domain (`POST /api/organisations/validate-email/`) to resolve tenant `base_url` (default fallback `https://default.dev.sms.visionariesai.com` in `auth.ts` / `https://vai.dev.sms.visionariesai.com` in `apiService.ts`), then authenticates via `POST /api/get-token/`.
  - Attaches `Authorization: Token <token>` dynamically from `AsyncStorage`; never injects fallback tokens.
  - On `401` from protected endpoints, `apiService.ts` clears `auth_token`, `user_data`, `mock_persona_id`, and offline cache, and triggers `onUnauthorized`.
- **7 Supported Personas (Verified in `mockPreviewBootstrap.ts` & `mock-backend/middleware/auth.middleware.js`):**
  - `admin` (id `1`, Org 1), `branch_admin` (id `10`, Org 1), `student` (id `11`, Org 1), `teacher` (id `12`, Org 1), `parent` (id `14`, Org 1), `accountant` (id `15`, Org 1), `org_b_admin` (id `16`, Org 2).
- **Authorization & Route Guards:**
  - `SideDrawer.tsx`, `MASTER_NAVIGATION_CONFIG`, and permission helpers dynamically filter menu groups by persona, role permissions, and organization/branch scope.
  - Direct unauthorized route access renders `AccessDeniedScreen` or redirects away via session/route guards.
  - Legacy `/_mock/*` routes (`analytics`, `staff-payroll`, `student-marks`, `transport`) redirect to live routes.

---

## 4. Major Functional Modules & Workflows
- **Finance (`app/finance/*`, `app/invoice.tsx`, `app/expense-claims.tsx`):** Student fee list/details/analytics/structures, fee payment recording, invoices, expenses & income dashboards, school expenditure, money requests, salary templates, staff payroll & payslips.
- **Academics & Exams (`app/academics/*`, `app/exams/*`, `app/(tabs)/classes.tsx`, `app/attendance-dashboard.tsx`):** Classes & sections, classroom allocation, class/staff timetables, online classes, student attendance & dashboards, exam scheduling, question bank, marks entry, marks tables, and student/teacher performance analytics.
- **Operations (`app/tasks/*`, `app/leave/*`, `app/inventory*`, `app/transport.tsx`, `app/hostel/*`, `app/timesheet.tsx`, `app/my-performance/*`):** Task creation/submissions/reviews, leave requests/quota/holiday calendar, inventory & stationery dashboards with negative-stock prevention, transport vehicles/routes/assignments, hostel rooms/bookings/visitors/canteen/inventory/analytics, and timesheets.
- **Communications & Campus Life (`app/chat.tsx`, `app/(tabs)/events.tsx`, `app/(tabs)/notifications.tsx`, `app/(tabs)/settings.tsx`, `app/support.tsx`, `app/sports.tsx`, `app/library/*`, `app/(tabs)/foodcourt.tsx`, `app/(tabs)/explore.tsx`, `app/my-rewards.tsx`):** 1:1 & group chat messaging with role/tenant access rules, events & RSVP, notices/announcements, in-app notification feed & per-user preferences, support tickets, sports teams/fixtures, library resources/e-courses, rewards ledger, food court ordering, and explore search.

---

## 5. Theme, Responsive UI & Offline Resilience
- **Light/Dark Theme (`contexts/ThemeContext.tsx` & `app/(tabs)/settings.tsx`):** Centralized tokens (`lightColors`, `darkColors`) persisted under `AsyncStorage` key `theme_mode` (`light` | `dark` | `system`) and font size under `font_size`.
- **Responsive Layout:** Reactive `useWindowDimensions` layouts across dashboards, split desktop `/chat` view vs mobile view, tables, modals, and `KeyboardAvoidingView` safe-area screens.
- **Offline Hardening (`contexts/NetworkContext.tsx`, `api/offlineCache.ts`, `components/OfflineBanner.tsx`):** Detects connectivity changes (`online`/`offline` web listeners + Axios network failure tracking + health probe retry), displays the offline/reconnecting banner, and serves org/user-scoped cached read-only GET responses during outages.

---

## 6. Mock Backend Development & Testing Workflows
- `npm run mock:backend` — Runs `mock-backend/server.js` on port `8000` (health check `GET /health`, HTML inspector `/preview`).
- `npm run mock:dev` — Runs `mock-backend/start-dev.js` (starts mock backend + `expo start` with `EXPO_PUBLIC_MOCK_AUTH=true`).
- `npm run mock:web` — Starts mock backend + Expo Web preview.
- `npm run mock:test` — Executes 229 endpoint, pagination, filter, auth, and CRUD integration checks (`mock-backend/verify-endpoints.js`).
- Additional QA scripts in `mock-backend/`: `test-auth-preview.js`, `test-route-audit.js`, `test-login-role-selector.js`, `test-role-navigation-qa.js`.

---

## 7. Production Build & Deployment Instructions
- **Production Isolation Check:** Mock preview helpers (`isMockPreviewEnabled` in `contexts/mockPreviewBootstrap.ts`, `api/auth.ts`, `api/apiService.ts`) require `__DEV__ && process.env.EXPO_PUBLIC_MOCK_AUTH === "true"`; `mock-backend/server.js` returns `403` on `/api/mock-auth/*` when `NODE_ENV=production`. Always unset `EXPO_PUBLIC_MOCK_AUTH` (or set to `"false"`) before production builds.
- **Web Production Export:**
  ```powershell
  $env:NODE_ENV='production'
  $env:EXPO_PUBLIC_MOCK_AUTH='false'
  npx expo export --platform web --clear
  ```
  Outputs static site + bundles to `dist/` (99 static routes verified). Deploy `dist/` to any static CDN/web host configured with SPA/static route support.
- **Native Builds via EAS (`eas.json` profiles: `internal`, `staging`, `production`):**
  - Linked EAS project: `@safikumar00/visionariesai-school-system` (`4b4ab043-23ad-420e-a688-cfdf81bc9ac7`).
  - Run `eas build --platform android --profile production` (requires EAS project Android keystore setup on first interactive run or CI secrets).
  - Run `eas build --platform ios --profile production` (requires Apple Developer credentials configured in EAS or macOS/Xcode for local archive).

---

## 8. Handover Checklist & Known Prerequisites
- [x] All Steps 1–10 engineering tasks implemented and regression-tested (`tsc`, Jest, mock backend tests, ESLint).
- [x] Expo Web static production export (`dist/`) built cleanly with zero errors.
- [ ] Run EAS native builds (`eas build --platform android|ios --profile production`) with store signing credentials.
- [ ] Execute physical device/emulator smoke test against the live staging/production backend (`https://vai.dev.sms.visionariesai.com` / tenant subdomain).
- [ ] Configure real FCM/APNs credentials when ready to replace simulated push notification delivery in `settings.tsx` and backend notification dispatch.
