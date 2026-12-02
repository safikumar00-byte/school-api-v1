# VisionariesAI School Management System
# 10-Step Application Completion Project Plan

**Document Date:** December 2, 2026  
**Auditor:** Senior Architect & Application QA Specialist  
**Execution Phase:** Steps 1–10 Completed & Audited (Production Web Build & Final Handover Delivered)  

---

## Roadmap Overview

```mermaid
flowchart TD
    S1[Step 1: Codebase Audit & Baseline] --> S2[Step 2: Core Architecture & Session Stabilization]
    S2 --> S3[Step 3: Global State & Shared UI Components]
    S3 --> S4[Step 4: Role-Based Navigation Architecture & Route Guards]
    S4 --> S5[Step 5: Finance, Fees, Payroll & Invoicing Workflows]
    S5 --> S6[Step 6: Academics, Attendance & Examination Workflows]
    S6 --> S7[Step 7: Tasks, Leave, Timesheet & Performance Management]
    S7 --> S8[Step 8: Hostel, Inventory & Campus Operations]
    S8 --> S9[Step 9: UI/UX, Theme Styling & Linter Polish]
    S9 --> S10[Step 10: Final Verification, QA Automation Suite & Handover]
```

---

## Detailed Phase Breakdown

### Step 1: Full Application Audit, Codebase Discovery & Baseline Verification
- **Status:** ✅ **COMPLETED**
- **Dependencies:** None
- **Objective:** Establish an accurate codebase inventory, document all routes and screens, audit personas, establish technical baselines, and catalog all issues without altering existing functionality.
- **Assigned Issues:** Codebase discovery & cataloging for ISS-001 through ISS-020.
- **Files Inspected:** `app/`, `components/`, `contexts/`, `hooks/`, `api/`, `mock-backend/`.
- **Deliverables:**
  - `APPLICATION_AUDIT.md`
  - `APPLICATION_ISSUES.md`
  - `APPLICATION_BASELINE.md`
  - `TEN_STEP_EXECUTION_PLAN.md`
- **Acceptance Criteria Verification:**
  - Discovered 87 filesystem route files across `app/`.
  - Audited 7 personas and baseline login behaviors.
  - Baseline test metrics recorded with 0 code regressions.

---

### Step 2: Core Architecture, API Layer & Session Stabilization
- **Status:** ✅ **COMPLETED & AUDITED**
- **Dependencies:** Step 1
- **Objective:** Eliminate React hook lifecycle violations, remove fallback demo credentials, standardize API client response unwrapping across mock and production modes, classify all 87 routes with deny-by-default guards, enforce multi-tenant organization isolation, eliminate `DashboardScreen` crashes, and verify backend authorization.
- **Assigned Issues:**
  - `ISS-001`: Move conditional hooks to top of `MockPreviewIndicator.tsx` (✅ Resolved).
  - `ISS-002`: Eliminate hardcoded demo token fallback in `apiService.ts` (✅ Resolved).
  - `ISS-003`: Complete route permissions coverage for all 87 registered routes with strict deny-by-default in `ROUTE_PERMISSION_RULES` (✅ Resolved).
  - `ISS-004`: Add Jest test suites covering authorization, API unwrapping, and organization isolation (✅ Resolved, 19/19 passing).
  - `ISS-005`: Scope branch options in `GlobalFiltersContext` to the authenticated user's organization (✅ Resolved).
  - `ISS-010`: Fix unescaped entities in `ErrorBoundary.tsx`, `index.tsx`, `foodcourt.tsx` (✅ Resolved).
  - `ISS-020`: Fix Dashboard tasks unwrapping TypeError in `app/(tabs)/index.tsx`, `api/apiService.ts`, and `hooks/useApi.ts` (✅ Resolved).
- **Files Inspected & Modified:**
  - `contexts/AuthContext.tsx`, `contexts/GlobalFiltersContext.tsx`, `api/apiService.ts`, `hooks/useApi.ts`
  - `authorization/route-permissions.ts`, `authorization/role-permissions.ts`, `authorization/navigation-resolver.ts`
  - `mock-backend/middleware/auth.middleware.js`, `mock-backend/controllers/users.controller.js`
  - `app/(tabs)/index.tsx`, `components/MockPreviewIndicator.tsx`, `components/ErrorBoundary.tsx`
- **Deliverables:**
  - `STEP_2_FINAL_ACCEPTANCE_REPORT.md` (✅ 100% Passed)
  - `STEP_2_SECURITY_COVERAGE_MATRIX.md` (✅ 87/87 Routes Reconciled & Classified)
  - `STEP_2_REMAINING_ISSUES.md` (✅ Zero Blocking Issues Documented)
- **Acceptance Criteria Verification:**
  - `npx tsc --noEmit` exits with 0 errors (✅ Clean).
  - `npm run lint` exits with 0 errors (✅ Clean).
  - Mock backend test suite passes 229/229 endpoints (✅ Clean).
  - Jest test suites pass 19/19 tests (✅ Clean).
  - Comprehensive backend security audit passes 60/60 probes across all 9 endpoint families with 0 data leakage (✅ Clean).
  - Security and API edge cases pass 7/7 verification checks (✅ Clean).
  - Static Expo web export compiles all 99 routes cleanly (✅ Clean).

---

### Step 3: Global State, Filters & Shared UI Standardization
- **Status:** ✅ **COMPLETED & AUDITED**
- **Dependencies:** Step 2
- **Objective:** Standardize contextual back navigation across secondary screens, provide one-click filter resets on `<EmptyState />` and filter bars, synchronize academic year, branch, standard, and section state across detail views, eliminate duplicate local state, and ensure cross-tenant cache safety.
- **Assigned Issues:**
  - `ISS-018`: Standardize back navigation button support in `TopBar.tsx` for deep routes (✅ Resolved).
  - `ISS-019`: Add action buttons to `<EmptyState />` for filter resets (✅ Resolved).
  - Synchronize `GlobalFiltersContext` branch, academic year, standard, and section parameters with all entity listing screens (✅ Resolved).
  - Eliminate isolated local state in `expenses-dashboard.tsx`, `income-dashboard.tsx`, `inventory.tsx`, `inventory-management.tsx`, and `student-fee-structure.tsx` (✅ Resolved).
- **Files Inspected & Modified:**
  - `contexts/GlobalFiltersContext.tsx`
  - `components/TopBar.tsx`
  - `components/EmptyState.tsx`
  - `components/ModalDropdownFilter.tsx`
  - `components/GlobalFilters.tsx`
  - `__tests__/global-filters.test.ts`
  - Core & deep screens: `finance/student-fee-list.tsx`, `finance/student-fee-details.tsx`, `finance/expenses-dashboard.tsx`, `finance/income-dashboard.tsx`, `finance/student-fee-analytics.tsx`, `finance/student-fee-structure.tsx`, `users.tsx`, `tasks/task-list.tsx`, `tasks/task-submissions.tsx`, `tasks/add-edit-task.tsx`, `academics/student-attendance.tsx`, `academics/classroom.tsx`, `academics/online-class.tsx`, `academics/class-timetable.tsx`, `academics/staff-timetable.tsx`, `academics/student-marks.tsx`, `academics/student-performance.tsx`, `academics/teacher-performance.tsx`, `attendance-dashboard.tsx`, `exams/student-marks-analytics.tsx`, `exams/student-exam-timetable.tsx`, `inventory.tsx`, `inventory-dashboard.tsx`, `inventory-management.tsx`, `hostel/hostel-analytics.tsx`, `hostel/hostel-rooms.tsx`, `hostel/hostel-students.tsx`, `(tabs)/classes.tsx`, `leave/leave-requests.tsx`.
- **Deliverables:**
  - `STEP_3_COMPLETION_REPORT.md` (✅ 100% Passed)
  - Unit test suite `__tests__/global-filters.test.ts` (✅ 6/6 tests passed)
- **Acceptance Criteria Verification:**
  - `npx tsc --noEmit` exits with 0 errors (✅ Clean).
  - `npm test -- --watchAll=false` passes 4/4 suites (25/25 tests) (✅ Clean).
  - `npm run mock:test` passes 229/229 endpoints (✅ Clean).
  - `npm run lint` exits with 0 errors (✅ Clean).
  - All deep screens feature contextual back navigation returning to their parent lists (✅ Verified).
  - Empty search/filter results offer interactive filter reset buttons that restore full listings (✅ Verified).
  - Changing global branch or academic year re-queries active entity hooks without manual page reloads (✅ Verified).

---

### Step 4: Role-Based Navigation Architecture, Route Guards & Legacy Mock Redirects
- **Status:** ✅ **COMPLETED** (Verified 2026-11-25)
- **Dependencies:** Step 2, Step 3
- **Objective:** Connect secondary screens into `SideDrawer.tsx` based on `MASTER_NAVIGATION_CONFIG`, redirect legacy `app/_mock/` routes to canonical production paths, and enforce deep link route protection with `<AccessDeniedScreen />`.
- **Assigned Issues:**
  - `ISS-012`: Redirect legacy `app/_mock/` routes (`_mock/analytics`, `_mock/staff-payroll`, `_mock/student-marks`, `_mock/transport`) to canonical paths.
  - Ensure `SideDrawer.tsx` displays active route highlighting and reflects role permissions dynamically.
  - Enforce browser back/forward URL guards using `<AccessDeniedScreen />` when unauthorized direct URLs are visited.
- **Files Modified / Created:**
  - `components/SideDrawer.tsx` (auto-expansion for active section, non-navigating `#` grouping headers, dynamic role-based filtering)
  - `components/AccessDeniedScreen.tsx` (unauthenticated login redirect fallback, user/role badge, return to dashboard)
  - `app/_layout.tsx` (unauthenticated route protection, `AccessDeniedScreen` integration, public route pass-through)
  - `authorization/navigation-config.ts` (hierarchical grouping structure, 0 duplicates, all 38 secondary and primary routes registered)
  - `authorization/navigation-resolver.ts` (parent pruning when 0 children authorized, child-derived authorization for `#` groups)
  - `authorization/route-permissions.ts` (deny-by-default route permissions and pattern matching)
  - `app/_mock/analytics.tsx` (redirects to `/(tabs)/analytics`)
  - `app/_mock/staff-payroll.tsx` (redirects to `/finance/staff-payroll`)
  - `app/_mock/student-marks.tsx` (redirects to `/academics/student-marks`)
  - `app/_mock/transport.tsx` (redirects to `/transport`)
  - `__tests__/navigation-resolution.test.ts` (18 unit tests validating all 7 personas, parent pruning, and `_mock` route guards)
- **Deliverables:**
  - `STEP_4_COMPLETION_REPORT.md` (✅ 100% Passed)
  - Unit test suite `__tests__/navigation-resolution.test.ts` (✅ 18/18 tests passed)
- **Acceptance Criteria Verification:**
  - `npx tsc --noEmit` exits with 0 errors (✅ Clean).
  - `npm test -- --watchAll=false` passes 5/5 suites (43/43 tests) (✅ Clean).
  - `npm run mock:test` passes 229/229 endpoints (✅ Clean).
  - `npm run lint` exits with 0 errors (✅ Clean).
  - Visiting legacy `/_mock/*` routes cleanly redirects to canonical paths preserving query parameters (✅ Verified).
  - Direct URL access to unauthorized routes strictly renders `AccessDeniedScreen` with contextual reasoning and navigation return (✅ Verified).
  - All 7 personas receive dynamic, permission-filtered sidebars with zero cross-role leakage (✅ Verified).

---

### Step 5: Finance, Fees, Payroll, Salaries & Invoicing Workflows
- **Status:** ✅ **COMPLETED & AUDITED** (Verified 2026-11-25)
- **Dependencies:** Step 4
- **Objective:** Complete financial workflows, virtualize heavy fee ledgers, validate fee collection forms, harden expense voucher tracking, generate student fee invoices, connect payslips, and enable digital wallet transactions.
- **Assigned Issues:**
  - `ISS-013`: Virtualize `app/finance/student-fee-list.tsx` with `FlatList` pagination & windowing (✅ Resolved).
  - Complete and connect `/finance/money-request.tsx`, `/finance/school-expenditure.tsx`, and `/invoice.tsx` (✅ Resolved).
  - Validate petty cash disbursement workflows, staff payroll processing, and salary slip generation (✅ Resolved).
  - Connect student & staff digital wallet (`app/(tabs)/wallet.tsx`) with real-time balance reload and transactions (✅ Resolved).
- **Files Modified / Implemented:**
  - `mock-backend/controllers/finance.controller.js` & `mock-backend/routes/finance.routes.js` (added fee payment, payroll CRUD, income CRUD, money request CRUD endpoints with real-time balance mutation).
  - `mock-backend/controllers/extended.controller.js` & `mock-backend/routes/extended.routes.js` (added invoices POST/PATCH, expenses PATCH endpoints).
  - `api/apiService.ts` & `hooks/useApi.ts` (added typed methods & reactive hooks for all finance endpoints).
  - `app/finance/student-fee-list.tsx` (virtualized with `FlatList`, fixed navigation params).
  - `app/finance/student-fee-details.tsx` (real-time fee balance update, "Record Fee Payment" interactive modal, and official printable/downloadable receipt modal).
  - `app/finance/income-dashboard.tsx` (connected to `useIncomeRecords`, miscellaneous revenue streams list, "+ Record Income" modal, and combined net profit calculation).
  - `app/finance/money-request.tsx` (connected to `useMoneyRequests`, create request modal with `apiService.createMoneyRequest`, and admin Approve/Reject actions).
  - `app/expense-claims.tsx` (connected to `useExpenseClaims`, create claim form with `apiService.createExpenseClaim`, and Approve/Reject actions).
  - `app/finance/staff-payroll.tsx` (connected to `usePayrollRecords`, "Mark as Paid" action with `apiService.updatePayrollRecord`, "+ Create Payroll" modal, and official employee payslip view).
  - `app/invoice.tsx` (connected to `useInvoices`, create invoice modal with `apiService.createInvoice`, and "Mark as Paid" action).
  - `app/(tabs)/wallet.tsx` (connected to `useWalletBalance` and `useWalletTransactions`, quick and custom reload with `apiService.topupWallet`).
  - `__tests__/finance-workflows.test.ts` (comprehensive unit test suite covering fee payments, net pay calculation, invoices, money requests, income records, and wallet top-ups).
- **Deliverables:**
  - `STEP_5_COMPLETION_REPORT.md` (✅ 100% Passed)
  - Unit test suite `__tests__/finance-workflows.test.ts` (✅ 8/8 tests passed)
- **Acceptance Criteria Verification:**
  - `npx tsc --noEmit` exits with 0 errors (✅ Clean).
  - `npm test -- --watchAll=false` passes 6/6 suites (51/51 tests) (✅ Clean).
  - `npm run mock:test` passes 229/229 endpoints (✅ Clean).
  - `npm run lint` exits with 0 errors (✅ Clean).
  - Student fee list virtualized with `FlatList` with initial windowing, eliminating frame drops on large rosters (✅ Verified).
  - Invoices generate correct student fee line items and printable receipts (✅ Verified).
  - Money requests and expense claims transition smoothly through Pending, Approved, and Rejected states (✅ Verified).
  - Staff payroll calculates net take-home pay, issues official salary slips, and processes payments (✅ Verified).
  - Digital wallet top-ups immediately increment active balance and append transaction logs (✅ Verified).

---

### Step 6: Academics, Attendance, Examination & Grading Workflows
- **Status:** ✅ **COMPLETED & AUDITED** (December 1, 2026)
- **Dependencies:** Step 4, Step 5
- **Objective:** Complete classes & classroom management, student & staff timetables, student attendance marking & dashboard analytics, student marks & grade entry, exam scheduling & question creation, online classes, and academic performance views across all 7 personas.
- **Assigned Issues:**
  - `ISS-008`: Add strict form validation to `/exams/create-question.tsx` (MCQ options & correct answer, True/False, Subjective model answer) and `/exams/schedule-exam.tsx` (date/time format & slot conflict detection).
  - `ISS-014`: Replace static stub in `/academics/online-class.tsx` with interactive meeting session cards, scheduling modal, and `Go Live`/`End` status transitions.
  - Complete daily attendance marking flow in `/academics/student-attendance.tsx` with bulk upsert persistence, role-scoped visibility, and live attendance dashboard recalculation.
- **Files Modified & Implemented:**
  - `mock-backend/data/users.data.js`, `mock-backend/data/academic.data.js`, `mock-backend/data/attendance.data.js`, `mock-backend/data/exams.data.js` (org/branch scoping, Rohan Verma student persona, Priya Sharma teacher persona, Org B records, teacher-keyed `mockTeacherTimetable`, classrooms, online classes, class timetables)
  - `mock-backend/controllers/academic.controller.js`, `mock-backend/controllers/attendance.controller.js`, `mock-backend/controllers/exams.controller.js`, `mock-backend/middleware/auth.middleware.js`, `mock-backend/routes/*.js`, `mock-backend/test-calls.json`
  - `api/apiService.ts`, `hooks/useApi.ts`
  - `app/(tabs)/classes.tsx`, `app/academics/classroom.tsx`, `app/academics/class-timetable.tsx`, `app/academics/staff-timetable.tsx`, `app/academics/online-class.tsx`
  - `app/academics/student-attendance.tsx`, `app/attendance-dashboard.tsx`
  - `app/exams/student-exam-timetable.tsx`, `app/exams/schedule-exam.tsx`, `app/exams/create-question.tsx`, `app/exams/student-marks-analytics.tsx`, `app/exams/student-marks-table.tsx`
  - `app/academics/student-marks.tsx`, `app/academics/student-performance.tsx`, `app/academics/teacher-performance.tsx`
  - `__tests__/academic-workflows.test.ts` (unit tests covering classes/classrooms/timetables, bulk attendance persistence, exam scheduling, question bank creation, marks entry, and student performance).
- **Deliverables:**
  - `STEP_6_COMPLETION_REPORT.md` (✅ 100% Passed)
  - Unit test suite `__tests__/academic-workflows.test.ts` (✅ 5/5 tests passed)
- **Acceptance Criteria Verification:**
  - `npx tsc --noEmit` exits with 0 errors (✅ Clean).
  - `npm test -- --watchAll=false` passes 7/7 suites (56/56 tests) (✅ Clean).
  - `npm run mock:test` passes 229/229 endpoints (✅ Clean).
  - `npm run lint` exits with 0 errors (228 pre-existing warnings) (✅ Clean).
  - Question creator validates MCQ options/correct answer, True/False, and Subjective model answers (✅ Verified).
  - Exam scheduler enforces conflict detection (HTTP 409) and valid time formatting (✅ Verified).
  - Attendance marking persists student present/absent/late status via bulk upsert API with Student/Parent own-record scoping (✅ Verified).
  - Marks entry enforces `[0, max]` bounds (HTTP 400), duplicate handling (HTTP 409 / overwrite), auto-grade computation, and live analytics aggregation (✅ Verified).

---

### Step 7: Operations, Tasks, Leave, Transport & Hostel Management
- **Status:** ✅ **COMPLETED & AUDITED** (December 1, 2026)
- **Dependencies:** Step 4, Step 6
- **Objective:** Complete operational workflows end-to-end across Tasks & Submissions, Leave Requests & Quotas, Inventory & Stock Movements, Transport Fleet/Routes/Assignments, Hostel Rooms/Allocations/Visitors/Inventory, and Notification routing across all 7 personas.
- **Files Modified & Implemented:**
  - `mock-backend/utils/response.js`, `mock-backend/middleware/auth.middleware.js`, `mock-backend/test-calls.json`
  - `mock-backend/data/tasks.data.js`, `leave.data.js`, `inventory.data.js`, `transport.data.js`, `hostel.data.js`, `events.data.js`
  - `mock-backend/controllers/tasks.controller.js`, `leave.controller.js`, `inventory.controller.js`, `transport.controller.js`, `hostel.controller.js`, `events.controller.js`
  - `mock-backend/routes/inventory.routes.js`, `transport.routes.js`, `hostel.routes.js`, `events.routes.js`
  - `api/apiService.ts`, `hooks/useApi.ts`
  - `app/tasks/task-list.tsx`, `add-edit-task.tsx`, `task-submissions.tsx`, `app/my-tasks.tsx`, `app/my-performance/task.tsx`
  - `app/leave/leave-requests.tsx`, `leave-quota.tsx`, `holiday-calendar.tsx`
  - `app/inventory-dashboard.tsx`, `app/inventory.tsx`, `app/inventory-management.tsx`, `app/inventory/stationery.tsx`
  - `app/transport.tsx`
  - `app/hostel/hostel-rooms.tsx`, `hostel-students.tsx`, `room-list.tsx`, `booking-list.tsx`, `hostel-visitors.tsx`, `visitor-list.tsx`, `add-visitor.tsx`, `hostel-inventory.tsx`, `hostel-analytics.tsx`
  - `app/(tabs)/notifications.tsx`
  - `__tests__/operations-workflows.test.ts` (end-to-end HTTP integration & API contract tests across all Step 7 workflows and role/tenant guards).
- **Deliverables:**
  - `STEP_7_COMPLETION_REPORT.md` (✅ 100% Passed)
  - Integration test suite `__tests__/operations-workflows.test.ts` (✅ 6/6 tests passed)
- **Acceptance Criteria Verification:**
  - `npx tsc --noEmit` exits with 0 errors (✅ Clean).
  - `npm test -- --watchAll=false` passes 8/8 suites (62/62 tests) (✅ Clean).
  - `npm run mock:test` passes 229/229 endpoints (✅ Clean).
  - `npm run lint` exits with 0 errors (211 pre-existing warnings) (✅ Clean).
  - Task create → assign → student submit → teacher review → completion sync verified end-to-end (✅ Verified).
  - Leave date validation, duplicate overlap rejection (`409`), admin-only approval (`403` guard), and quota sync verified (✅ Verified).
  - Inventory negative-stock block (`400`), issue/return movements, and live dashboard computation verified (✅ Verified).
  - Transport route/vehicle/assignment CRUD & Parent/Student scoped read-only visibility verified (✅ Verified).
  - Hostel room creation, bed allocation duplicate/capacity guards (`409`/`400`), transfer/release, and Org B tenant isolation verified (✅ Verified).

---

### Step 8: Communications, Chat, Push Notifications & Campus Life
- **Status:** ✅ **COMPLETED & AUDITED** (December 2, 2026)
- **Dependencies:** Step 4, Step 7
- **Objective:** Connect communication and campus-life workflows end-to-end across Chat & Parent-Teacher/Group messaging, Notice Board Announcements with audience targeting & expiry, Events Calendar & RSVP, In-App Notifications & Category Preferences, Support Desk updates, Food Court, Sports, Library/E-Courses, Rewards, and Explore discovery.
- **Files Modified & Implemented:**
  - `mock-backend/data/communication.data.js`, `events.data.js`
  - `mock-backend/controllers/communication.controller.js`, `events.controller.js`, `extended.controller.js`
  - `mock-backend/routes/communication.routes.js`, `events.routes.js`, `extended.routes.js`
  - `mock-backend/middleware/auth.middleware.js`
  - `api/apiService.ts`, `hooks/useApi.ts`
  - `app/chat.tsx`, `app/support.tsx`
  - `app/(tabs)/index.tsx`, `app/(tabs)/events.tsx`, `app/(tabs)/notifications.tsx`, `app/(tabs)/settings.tsx`
  - `app/(tabs)/foodcourt.tsx`, `app/(tabs)/explore.tsx`, `app/sports.tsx`, `app/my-rewards.tsx`, `app/library/resources.tsx`, `app/library/ecourse.tsx`
  - `__tests__/communication-workflows.test.ts` (end-to-end HTTP integration & API contract tests across Step 8 workflows and role/tenant guards).
- **Deliverables:**
  - `STEP_8_COMPLETION_REPORT.md` (✅ 100% Passed)
  - Integration test suite `__tests__/communication-workflows.test.ts` (✅ 7/7 tests passed)
- **Acceptance Criteria Verification:**
  - `npx tsc --noEmit` exits with 0 errors (✅ Clean).
  - `npm test -- --watchAll=false` passes 9/9 suites (69/69 tests) (✅ Clean).
  - `npm run mock:test` passes 229/229 endpoints (✅ Clean).
  - `npm run lint` exits with 0 errors (199 pre-existing warnings) (✅ Clean).
  - Chat messaging persistence, unread badges, mark-as-read, parent-teacher / group channel isolation (`403` for unrelated student / staff-only channels), and `event.title` fix verified (✅ Verified).
  - Announcement audience targeting (`all`, `staff`, `teachers`, `students`, `parents`), expiry/unpublished filtering, mark-read, and Event date validation (`400`) + RSVP persistence verified (✅ Verified).
  - Notification unread counts, per-user preference persistence (`GET/PUT /api/notifications/preferences/`), and Campus Life live backend connections verified (Note: native device push/FCM/APNs is simulated via in-app backend state only) (✅ Verified).

---

### Step 9: Cross-Platform Styling, Dark Mode & Offline Hardening
- **Status:** ✅ **COMPLETED & AUDITED** (December 2, 2026)
- **Dependencies:** Step 5, Step 6, Step 7, Step 8
- **Objective:** Standardize light/dark themes across navigation, auth, forms, modals, and charts; replace static boot-time window dimensions with responsive hooks across mobile/tablet/desktop; harden safe-area/keyboard platform handling; and add zero-dependency network detection, offline banner + retry, scoped read-only GET cache fallback, and automatic 401 session-expiry cleanup.
- **Files Created & Modified:**
  - `api/offlineCache.ts`, `contexts/NetworkContext.tsx`, `components/OfflineBanner.tsx`
  - `contexts/ThemeContext.tsx`, `contexts/AuthContext.tsx`, `api/apiService.ts`, `hooks/useApi.ts`
  - `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/events.tsx`, `app/(tabs)/notifications.tsx`, `app/(tabs)/settings.tsx`, `app/(tabs)/analytics.tsx`, `app/chat.tsx`, `app/onboarding/index.tsx`
  - `app/finance/expenses-dashboard.tsx`, `app/finance/income-dashboard.tsx`, `app/finance/student-fee-analytics.tsx`, `app/exams/student-marks-analytics.tsx`, `app/hostel/hostel-analytics.tsx`
  - `components/InputField.tsx`, `components/CustomAlert.tsx`, `components/EmptyState.tsx`, `components/ErrorBoundary.tsx`, `components/SideDrawer.tsx`, `components/GlobalFilters.tsx`, `components/ModalDropdownFilter.tsx`
  - `screens/auth/LoginScreen.tsx`, `screens/auth/OrganisationEmailScreen.tsx`
  - `__tests__/resilience-and-theme.test.ts` (offline cache scope isolation, TTL, network status transitions, friendly error mapping, and 401 session expiry handling).
- **Deliverables:**
  - `STEP_9_COMPLETION_REPORT.md` (✅ 100% Passed)
  - Unit & integration test suite `__tests__/resilience-and-theme.test.ts` (✅ 5/5 tests passed)
- **Acceptance Criteria Verification:**
  - `npx tsc --noEmit` exits with 0 errors (✅ Clean).
  - `npm test -- --watchAll=false` passes 10/10 suites (74/74 tests) (✅ Clean).
  - `npm run mock:test` passes 229/229 endpoints (✅ Clean).
  - `npm run lint` exits with 0 errors and 180 warnings (down from 199) (✅ Clean).
  - `npx expo config --type public` validates automatic UI style, New Architecture, bundle/package IDs, and Metro web config (✅ Clean).

---

### Step 10: Production Build, End-to-End Audit & Handover
- **Status:** ✅ **COMPLETED & AUDITED** (December 2, 2026)
- **Dependencies:** Step 9
- **Objective:** Perform final end-to-end project, security, runtime/browser, and build readiness verification, resolve discovered runtime bugs, export the Expo Web production bundle, and deliver final handover and verification documentation.
- **Files Modified in Step 10:**
  - `contexts/mockPreviewBootstrap.ts` (fixed demo persona user ID parity to match backend middleware `1, 10, 11, 12, 14, 15, 16` and scoped/cleared offline cache across persona switches)
  - `app/(tabs)/settings.tsx` (fixed `handleThemeChange` to call `setThemeMode(theme)` directly and added `testID` hooks for Settings theme controls)
  - `hooks/useApi.ts` & `contexts/GlobalFiltersContext.tsx` (gated `useBranches` and `useAcademicYears` on authentication in `GlobalFiltersProvider` and refetched on user/org change to eliminate unauthenticated `401` startup requests)
  - `mock-backend/test-auth-preview.js` & `mock-backend/test-role-navigation-qa.js` (updated missing-token guard assertion to `401` + valid-token `404` check, and stabilized Puppeteer persona-switch & splash settle timing)
- **Deliverables:**
  - `FINAL_PROJECT_HANDOVER.md`
  - `FINAL_VERIFICATION_REPORT.md`
  - `dist/` static production Expo Web export (`npx expo export --platform web --clear`)
- **Acceptance Criteria Verification:**
  - `npx tsc --noEmit` exits with 0 errors (✅ Clean).
  - `npm test -- --watchAll=false --no-color` passes 10/10 suites, 74/74 tests (✅ Clean).
  - `npm run mock:test` passes 229/229 API verification tests (✅ Clean).
  - `node mock-backend/test-auth-preview.js` passes 17/17 tests and `node mock-backend/test-route-audit.js` passes 83/83 audited screens (✅ Clean).
  - `npm run lint` exits with 0 errors and 180 pre-existing warnings (✅ Clean).
  - `npx expo export --platform web --clear` exits 0, producing 1 web bundle (3.02 MB) and 99 static routes in `dist/` (✅ Clean).
  - Live Puppeteer Chromium walkthrough verified 7 persona logins & switching, persona ID parity (`1, 12, 16`), 22 major module routes with 0 page/online console errors, dark-mode persistence, mobile (`390x844`) & desktop (`1280x800`) responsive layouts, offline banner + cached data, and `/_mock/analytics` redirect (✅ Verified).
  - Native Android/iOS builds require EAS Build (`eas build`) cloud signing or Android SDK / macOS Xcode (documented honestly in `FINAL_VERIFICATION_REPORT.md`).
