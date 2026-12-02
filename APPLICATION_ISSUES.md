# VisionariesAI School Management System
# Prioritized Application Issues & Defect Register (Step 1 Baseline)

**Document Date:** November 22, 2026  
**Auditor:** Senior Architect & QA Specialist  
**Execution Phase:** Step 1 of 10  

---

## Issue Summary Matrix

| Severity | Count | Primary Impact | Status |
| :--- | :---: | :--- | :--- |
| **Critical** | 1 | Architecture & React lifecycle violation | ✅ 1 Resolved |
| **High** | 5 | Security, multi-tenant boundaries, and data integrity | ✅ 4 Resolved, 1 In Progress |
| **Medium** | 8 | Form validations, missing stubs, unhandled response formats | 8 Pending |
| **Low** | 5 | Linting warnings, unescaped JSX characters, layout wrap | ✅ 1 Resolved, 4 In Progress |
| **Total Issues Identified** | **20** | | **6 Resolved, 14 Remaining** |

---

## Detailed Issues & Remediation Plan

### ISS-001: Conditional Hook Invocations in `MockPreviewIndicator.tsx`
- **Unique ID:** `ISS-001`
- **Module & Affected Route:** Shared Component (`components/MockPreviewIndicator.tsx`)
- **Severity:** Critical
- **Status:** ✅ **RESOLVED (in Step 2)**
- **Description:** 8 React hooks (`useRouter`, `useAuth`, `useState` (multiple), `useEffect`) were executed after an early return guard `if (!isMockPreviewEnabled()) return null;`.
- **Resolution Applied:** Moved all hook declarations to the unconditional top of `MockPreviewIndicator.tsx` before any conditional returns, returning `null` immediately prior to the JSX render. Linter errors eliminated.

---

### ISS-002: Hardcoded Production Fallback Token in `apiService.ts`
- **Unique ID:** `ISS-002`
- **Module & Affected Route:** API Client Layer (`api/apiService.ts`)
- **Severity:** High
- **Status:** ✅ **RESOLVED (in Step 2)**
- **Description:** When no authentication token was found in `AsyncStorage`, the request interceptor injected a hardcoded demo token (`35ffe211b31b6c6fa5ae8823f43ecf8c3d032cdc`).
- **Resolution Applied:** Completely removed the hardcoded demo token fallback. Protected requests without tokens now omit credentials and properly return HTTP 401. Response interceptor clears session keys upon 401.

---

### ISS-003: Unmapped Secondary Routes in Permission Rules
- **Unique ID:** `ISS-003`
- **Module & Affected Route:** Authorization Engine (`authorization/route-permissions.ts`)
- **Severity:** High
- **Status:** ✅ **RESOLVED (in Step 2)**
- **Description:** 29 secondary screens were not explicitly defined in `ROUTE_PERMISSION_RULES`.
- **Resolution Applied:** All 87 registered application routes are now explicitly classified in `authorization/route-permissions.ts`. Unknown protected routes are denied by default. Verified by unit tests.

---

### ISS-004: Missing Jest Test Suite Execution
- **Unique ID:** `ISS-004`
- **Module & Affected Route:** Test Harness (`__tests__/`, `package.json`)
- **Severity:** High
- **Status:** ✅ **RESOLVED (in Step 2)**
- **Description:** Running `npm test` failed with exit code 1 because Jest found zero test files.
- **Resolution Applied:** Installed `@types/jest` and created 3 focused Jest test suites in `__tests__/` (`authorization.test.ts`, `api-service.test.ts`, `organization-isolation.test.ts`). All 19 unit tests pass cleanly (`npm test`).

---

### ISS-005: Multi-Tenant Branch Filter Leakage in `GlobalFiltersContext`
- **Unique ID:** `ISS-005`
- **Module & Affected Route:** Global Filters (`contexts/GlobalFiltersContext.tsx`)
- **Severity:** High
- **Status:** ✅ **RESOLVED (in Step 2)**
- **Description:** Eleanor Cross (Org B Admin) could see Org 1 branches in the filter selector.
- **Resolution Applied:** Integrated `useAuth()` into `GlobalFiltersContext.tsx` to memoize `scopedBranches` by `user.organization.id`. Scoped Branch Admin to Branch 1. Added auto-reset on persona switch. Scoped backend `getBranches` endpoint to authenticated organization with HTTP 403 enforcement.

---

### ISS-006: Incomplete Placeholder Screen: Timesheet
- **Unique ID:** `ISS-006`
- **Module & Affected Route:** Staff Module (`app/timesheet.tsx`)
- **Severity:** Medium
- **Description:** The Timesheet screen contains placeholder text: `"{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} content will be implemented here"` rather than rendering an interactive log of staff hours.
- **Reproduction Steps:** Navigate to `http://localhost:8081/timesheet`.
- **Evidence:** `app/timesheet.tsx` line 67.
- **Proposed Resolution:** Implement the weekly timesheet log with day-by-day hour entries, project/task selection, and total hours calculation using mock timesheet data.
- **Planned Step:** Step 7 (Operational Modules: Tasks, Leave, Timesheet).

---

### ISS-007: Non-Functional Document Upload in `file-management.tsx`
- **Unique ID:** `ISS-007`
- **Module & Affected Route:** Operations (`app/file-management.tsx`)
- **Severity:** Medium
- **Description:** Document repository renders static file icons but clicking "Upload Document" or attempting to download files triggers simulated timeouts or lacks actual backend file handling.
- **Reproduction Steps:** Navigate to `/file-management` and click the upload action button.
- **Evidence:** `app/file-management.tsx` lacks `FormData` multipart file upload handlers and mock backend storage.
- **Proposed Resolution:** Add mock file metadata storage in `mock-backend/data/extended.data.js` and implement file upload/download state feedback.
- **Planned Step:** Step 7 (Operational Modules & File Management).

---

### ISS-008: Missing Client-Side Form Validation in Exam & Question Creation
- **Unique ID:** `ISS-008`
- **Module & Affected Route:** Exams Module (`app/exams/create-question.tsx`, `app/exams/schedule-exam.tsx`)
- **Severity:** Medium
- **Description:** Forms can be submitted with empty question text, invalid marks, or conflicting exam schedule dates without clear client-side validation warnings.
- **Reproduction Steps:** Open `/exams/create-question` and press "Save Question" with empty fields.
- **Evidence:** Submit handlers call `apiService` without validating minimum text length or required option selection.
- **Proposed Resolution:** Add inline validation errors, required field indicators, and disabled submit state until valid.
- **Planned Step:** Step 6 (Academics & Examination Workflows).

---

### ISS-009: Missing Client-Side Form Validation in Task Assignment
- **Unique ID:** `ISS-009`
- **Module & Affected Route:** Tasks Module (`app/tasks/add-edit-task.tsx`)
- **Severity:** Medium
- **Description:** Task creation modal allows submitting without assigned users or with due dates set earlier than the start date.
- **Reproduction Steps:** Open `/tasks/add-edit-task`, leave title or due date blank, and click submit.
- **Evidence:** No field-level validation errors are rendered prior to API dispatch.
- **Proposed Resolution:** Validate task title, from_date <= due_date, and at least one department or user selection before dispatching.
- **Planned Step:** Step 7 (Tasks & Performance Workflows).

---

### ISS-010: Unescaped Entities in JSX
- **Unique ID:** `ISS-010`
- **Module & Affected Route:** Shared Components (`components/ErrorBoundary.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/foodcourt.tsx`)
- **Severity:** Low
- **Status:** ✅ **RESOLVED (in Step 2)**
- **Description:** ESLint flagged unescaped apostrophes in `ErrorBoundary.tsx`, `index.tsx`, and `foodcourt.tsx`.
- **Resolution Applied:** Replaced literal apostrophes with `&apos;`. All 3 files pass ESLint with 0 errors.

---

### ISS-020: Dashboard Tasks Slice TypeError in `app/(tabs)/index.tsx`
- **Unique ID:** `ISS-020`
- **Module & Affected Route:** Dashboard (`app/(tabs)/index.tsx`, `api/apiService.ts`, `hooks/useApi.ts`)
- **Severity:** High
- **Status:** ✅ **RESOLVED (in Step 2)**
- **Description:** Console reported `TypeError: (tasks || []).slice is not a function` in `<DashboardScreen>` when `tasks` was returned as a non-array response object or error structure.
- **Resolution Applied:** Wrapped `apiService.getTasks` in `extractArrayData(response.data)`, updated `useTasks` hook to sanitize state with `extractArrayData(response)`, and guarded `safeTasks.slice` in `app/(tabs)/index.tsx`. Verified in live Chrome.

---

### ISS-011: Linter Warning Backlog (279 Warnings)
- **Unique ID:** `ISS-011`
- **Module & Affected Route:** Application-wide (40+ files)
- **Severity:** Low
- **Description:** 279 linter warnings for unused imports, unused state setters, missing hook dependencies, and duplicate `react-native` import statements.
- **Reproduction Steps:** Run `npm run lint`.
- **Evidence:** 279 `@typescript-eslint/no-unused-vars`, `react-hooks/exhaustive-deps`, and `import/no-duplicates` warnings.
- **Proposed Resolution:** Clean up unused imports and satisfy hook dependencies cleanly across all modified files during their respective phase.
- **Planned Step:** Step 2 through Step 9 progressively.

---

### ISS-012: Incomplete Non-Production Stubs in `app/_mock/`
- **Unique ID:** `ISS-012`
- **Module & Affected Route:** Mock Route Group (`app/_mock/analytics.tsx`, `staff-payroll.tsx`, `student-marks.tsx`, `transport.tsx`)
- **Severity:** Medium
- **Description:** Four files in `app/_mock/` are dead-end placeholder stubs with text `MOCK SCREEN - NOT USED IN PROD`. If navigated to directly, they present empty shells.
- **Reproduction Steps:** Open `http://localhost:8081/_mock/analytics`.
- **Evidence:** Static text `MOCK SCREEN - Analytics functionality to be implemented`.
- **Proposed Resolution:** Redirect these legacy mock routes to their canonical production routes (`/analytics`, `/finance/staff-payroll`, `/academics/student-marks`, `/transport`) or guard them with 404/redirects.
- **Planned Step:** Step 2 & Step 4.

---

### ISS-013: Missing Infinite Scroll / Pagination on Student Fee Ledger
- **Unique ID:** `ISS-013`
- **Module & Affected Route:** Finance Module (`app/finance/student-fee-list.tsx`)
- **Severity:** Medium / Performance
- **Description:** The student fee list attempts to render large collections without windowed virtualization or incremental pagination, leading to unnecessary memory overhead on low-end devices.
- **Reproduction Steps:** Open `/finance/student-fee-list` with 100+ student records.
- **Evidence:** `ScrollView` with `.map()` instead of a virtualized `FlatList` with `initialNumToRender` and `windowSize`.
- **Proposed Resolution:** Convert to `FlatList` with `onEndReached` pagination.
- **Planned Step:** Step 5 (Finance, Fees & Payroll Optimization).

---

### ISS-014: Static Video Stream Stub in Virtual Classroom
- **Unique ID:** `ISS-014`
- **Module & Affected Route:** Academics (`app/academics/online-class.tsx`)
- **Severity:** Medium
- **Description:** Online Class screen renders a static black box without interactive controls for muting, camera toggle, or launchable meeting links.
- **Reproduction Steps:** Open `/academics/online-class`.
- **Evidence:** Non-interactive preview container with placeholder text.
- **Proposed Resolution:** Implement interactive meeting room cards with meeting ID, join button, and simulated live stream preview.
- **Planned Step:** Step 6 (Academics & Classroom Management).

---

### ISS-015: Static GPS Map Coordinates in Campus Locations
- **Unique ID:** `ISS-015`
- **Module & Affected Route:** Operations (`app/locations.tsx`)
- **Severity:** Medium
- **Description:** Locations screen displays hardcoded coordinates without search, filtering by building type (Academic, Hostel, Sports), or interactive floor map tabs.
- **Reproduction Steps:** Open `/locations`.
- **Evidence:** Unfiltered static coordinate list.
- **Proposed Resolution:** Add category filters (Hostel blocks, Labs, Auditoriums, Sports ground) and interactive building detail modals.
- **Planned Step:** Step 8 (Campus Operations & Logistics).

---

### ISS-016: News Category Filter Layout Wrap in `explore.tsx`
- **Unique ID:** `ISS-016`
- **Module & Affected Route:** Core Tabs (`app/(tabs)/explore.tsx`)
- **Severity:** Low
- **Description:** Horizontal category pills wrap onto two lines awkwardly on narrow screens (<360px viewport).
- **Reproduction Steps:** Open `/explore` on a 320px viewport.
- **Evidence:** Pills stack unevenly instead of maintaining a horizontal `ScrollView`.
- **Proposed Resolution:** Wrap categories in a horizontal `ScrollView` with `showsHorizontalScrollIndicator={false}`.
- **Planned Step:** Step 8.

---

### ISS-017: Visitor Pass Add Form Missing Check-out Validation
- **Unique ID:** `ISS-017`
- **Module & Affected Route:** Hostel Module (`app/hostel/add-visitor.tsx`)
- **Severity:** Medium
- **Description:** Allows submitting a visitor record without student room verification or phone number format checking.
- **Reproduction Steps:** Open `/hostel/add-visitor` and enter single-digit contact numbers.
- **Evidence:** Form dispatches directly without phone regex or resident validation.
- **Proposed Resolution:** Add 10-digit phone number regex and validate host student room from mock resident list.
- **Planned Step:** Step 8 (Hostel Management).

---

### ISS-018: Inconsistent Page Header Back Navigation Across Deep Screens
- **Unique ID:** `ISS-018`
- **Module & Affected Route:** Navigation UI (Deep subroutes in `academics/`, `finance/`, `hostel/`)
- **Severity:** Medium
- **Description:** Certain deep sub-screens (e.g. `/finance/student-fee-details`, `/hostel/add-visitor`) render a generic TopBar with menu button instead of a contextual `< Back` navigation button.
- **Reproduction Steps:** Navigate from `/finance/student-fee-list` to `/finance/student-fee-details` and observe TopBar header.
- **Evidence:** Menu hamburger is rendered instead of a back arrow, requiring user to open the drawer to navigate back.
- **Proposed Resolution:** Support `showBackButton={true}` and `onBackPress={() => router.back()}` in `TopBar.tsx`.
- **Planned Step:** Step 2 & Step 4.

---

### ISS-019: Missing Empty State Action Buttons
- **Unique ID:** `ISS-019`
- **Module & Affected Route:** Shared UI (`components/EmptyState.tsx`, various screens)
- **Severity:** Low
- **Description:** When filters return zero results (e.g. searching for a nonexistent student or event), empty cards show text but lack a "Clear Filters" or "Add New" action button.
- **Reproduction Steps:** Apply a branch/year filter combination with zero records.
- **Evidence:** Card displays text: "No records found" with no interactive action.
- **Proposed Resolution:** Add optional `actionLabel` and `onAction` callback props to `<EmptyState />`.
- **Planned Step:** Step 3.
