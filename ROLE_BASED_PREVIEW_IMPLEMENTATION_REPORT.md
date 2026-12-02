# VisionariesAI – Login Screen Role-Based Preview Selector & Direct Route Access Implementation Report

**Date:** November 21, 2026  
**Auditor / Architect:** Senior React Native / Expo Architect & Frontend Engineer  
**System:** VisionariesAI School Management System  
**Mode:** Development-Only Mock Preview (`__DEV__ && EXPO_PUBLIC_MOCK_AUTH === 'true'`)  
**Frontend URL:** `http://localhost:8081`  
**Mock Backend URL:** `http://localhost:8000`  
**Evidence Artifacts:** 9 High-Resolution Screenshots under `mock-backend/qa-screenshots/00_*`

---

## 1. Executive Summary

A dedicated, development-only **Role-Based Demo Access Selector** and **Role Route Explorer** have been implemented directly on the VisionariesAI sign-in screen ([screens/auth/LoginScreen.tsx](file:///d:/projects/github-sunilkumar029/school-api-v1/screens/auth/LoginScreen.tsx)).

This allows developers, stakeholders, and reviewers to instantly explore the complete application as any of the **seven predefined mock user personas** without manual credential entry, organization validation, or OTP.

### Key Deliverables:
1. **Preserved Original Login:** The standard email/password authentication form remains completely functional and visually unmodified at the top of the screen.
2. **"Explore Demo Access" Section:** Below the sign-in form, an expandable grid displays all seven personas with role badges, names, titles, organizational contexts, and descriptions.
3. **Instant Role Authentication:** Tapping **"Preview as [Role]"** on any persona card immediately establishes the mock session, loads user permissions, configures organization/branch context, clears stale cache, and navigates directly to the role's default landing screen.
4. **Role Route Explorer Modal ([components/RoleRouteExplorer.tsx](file:///d:/projects/github-sunilkumar029/school-api-v1/components/RoleRouteExplorer.tsx)):** Each persona card includes a **"🗺️ Routes"** action button that opens an interactive route directory showing all 54 application screens categorized across 10 modules, flagged with `[PERMITTED]` or `[RESTRICTED]` status, with one-click direct navigation to permitted routes.
5. **Updated Floating Preview Indicator ([components/MockPreviewIndicator.tsx](file:///d:/projects/github-sunilkumar029/school-api-v1/components/MockPreviewIndicator.tsx)):** Enhanced with active persona information, a **"🗺️ Browse Permitted Routes"** action, in-app persona swapping, and a **"🚪 Return to Demo Role Selector"** action that logs out and returns to the login screen.
6. **Strict Production Isolation:** All demo components and mock authentication endpoints are strictly guarded by `__DEV__ && process.env.EXPO_PUBLIC_MOCK_AUTH === 'true'` and are completely excluded in production builds.

---

## 2. Seven Predefined Mock Personas & Role Mappings

All seven requested personas are configured in both [contexts/mockPreviewBootstrap.ts](file:///d:/projects/github-sunilkumar029/school-api-v1/contexts/mockPreviewBootstrap.ts) and [mock-backend/auth-preview/mock-personas.js](file:///d:/projects/github-sunilkumar029/school-api-v1/mock-backend/auth-preview/mock-personas.js):

| Persona Name | System Role | Badge | Title | Organization / Branch Scope | Default Landing Route | Accessible Capabilities |
|---|---|---|---|---|---|---|
| **Alexander Hamilton** | `Admin` | 👑 Super Admin | Super Administrator | VisionariesAI Demo School (`visionariesai.com`) • Global Multi-Branch | `/` (Overview Dashboard) | Full superuser access to all 54 screens, user administration, multi-branch overview, finance, and system settings. |
| **Marcus Vance** | `Branch Admin` | 🏢 Branch Admin | Branch 1 Administrator | VisionariesAI Demo School (`branch1.school.local`) • Main Campus (Branch 1) | `/` (Branch Dashboard) | Local branch management, branch timetables, student rosters, and local operational reporting. |
| **Priya Sharma** | `Teacher` | 🧑‍🏫 Teacher | Senior Mathematics Teacher | VisionariesAI Demo School (`visionariesai.com`) • Main Campus (Branch 1) | `/academics/staff-timetable` | Class schedule, student attendance marking, homework creation, question bank, and exam grading. |
| **Rohan Verma** | `Student` | 🎓 Student | High School Student (Sec A) | VisionariesAI Demo School (`student.visionariesai.com`) • Main Campus (Branch 1) | `/academics/class-timetable` | Personal class timetable, homework submissions, student wallet, cafeteria food court, and rewards. |
| **Sunita Verma** | `Parent` | 👨‍👩‍👧 Parent | Student Guardian | VisionariesAI Demo School (`parents.local`) • Main Campus (Branch 1) | `/finance/student-fee-list` | Ward fee dues, payment history, receipts, attendance tracking, and academic holiday calendar. |
| **Deepak Mehta** | `Accountant` | 💼 Accountant | School Chief Accountant | VisionariesAI Demo School (`finance.visionariesai.com`) • Main Campus (Branch 1) | `/finance/expenses-dashboard` | P&L analytics, school expenditure log, student fee collections, salary templates, and payroll ledger. |
| **Eleanor Cross** | `Org B Admin` | 🌐 Org B Admin | Organization B Administrator | Horizon Academy (Org B) (`school-b.org`) • North Campus B (Branch 99) | `/` (Org B Dashboard) | Strict multi-tenant domain isolation; managing Organization B tenant data without cross-tenant leak. |

---

## 3. Role-to-Route Mapping & Permission Rules

The application route registry maps all 54 registered routes across 10 functional modules:

```text
VisionariesAI Application Registry (54 Screens)
├── Dashboard & Core
│   ├── / (Dashboard)                    [Universal]
│   ├── /(tabs)/events (Events Calendar)  [Universal]
│   ├── /(tabs)/notifications (Feed)      [Universal]
│   ├── /(tabs)/explore (Explore & News)  [Universal]
│   ├── /(tabs)/settings (Settings)       [Universal]
│   └── /(tabs)/analytics (Analytics)     [Admin, Branch Admin, Accountant, Org B Admin]
├── Academics
│   ├── /classes (Classes & Sections)     [Admin, Branch Admin, Teacher, Org B Admin]
│   ├── /department (Departments)         [Admin, Branch Admin, Org B Admin]
│   ├── /academics/staff-timetable        [Admin, Branch Admin, Teacher, Org B Admin]
│   ├── /academics/class-timetable        [Universal]
│   ├── /academics/classroom              [Admin, Teacher, Student, Org B Admin]
│   ├── /academics/online-class           [Admin, Teacher, Student, Org B Admin]
│   ├── /academics/student-marks          [Admin, Teacher, Org B Admin]
│   ├── /academics/student-performance    [Admin, Branch Admin, Teacher, Student, Parent, Org B Admin]
│   └── /academics/teacher-performance    [Admin, Branch Admin, Org B Admin]
├── Attendance
│   ├── /attendance-dashboard             [Admin, Branch Admin, Teacher, Accountant, Org B Admin]
│   ├── /academics/student-attendance     [Admin, Branch Admin, Teacher, Org B Admin]
│   └── /academics/staff-attendance       [Admin, Branch Admin, Org B Admin]
├── Examinations
│   ├── /exams/schedule-exam              [Admin, Branch Admin, Teacher, Org B Admin]
│   ├── /exams/create-question            [Admin, Teacher, Org B Admin]
│   ├── /exams/student-exam-timetable     [Universal]
│   ├── /exams/student-marks-analytics    [Admin, Branch Admin, Teacher, Org B Admin]
│   └── /exams/student-marks-table        [Admin, Teacher, Org B Admin]
├── Finance & Payroll
│   ├── /finance/expenses-dashboard       [Admin, Accountant, Org B Admin]
│   ├── /finance/income-dashboard         [Admin, Accountant, Org B Admin]
│   ├── /finance/student-fee-analytics    [Admin, Branch Admin, Accountant, Org B Admin]
│   ├── /finance/student-fee-list         [Admin, Branch Admin, Accountant, Parent, Org B Admin]
│   ├── /finance/student-fee-details      [Admin, Accountant, Parent, Student, Org B Admin]
│   ├── /finance/student-fee-structure    [Admin, Accountant, Org B Admin]
│   ├── /finance/salary-templates         [Admin, Accountant, Org B Admin]
│   ├── /finance/school-expenditure       [Admin, Accountant, Org B Admin]
│   ├── /finance/staff-payroll            [Admin, Accountant, Org B Admin]
│   └── /wallet (Student Wallet)          [Admin, Student, Parent, Org B Admin]
├── Leave Management
│   ├── /leave/leave-requests             [Admin, Branch Admin, Teacher, Accountant, Staff, Org B Admin]
│   ├── /leave/leave-quota                [Admin, Branch Admin, Teacher, Accountant, Staff, Org B Admin]
│   └── /leave/holiday-calendar           [Universal]
├── Inventory & Logistics
│   ├── /inventory-dashboard              [Admin, Branch Admin, Accountant, Staff, Org B Admin]
│   └── /inventory (Catalog)              [Admin, Branch Admin, Staff, Org B Admin]
├── Tasks & Workflow
│   ├── /tasks/task-list                  [Admin, Branch Admin, Teacher, Staff, Org B Admin]
│   ├── /tasks/add-edit-task              [Admin, Branch Admin, Teacher, Staff, Org B Admin]
│   ├── /tasks/task-submissions           [Admin, Branch Admin, Teacher, Staff, Org B Admin]
│   └── /my-tasks (Personal Tasks)        [Universal]
├── Personal & Campus Life
│   ├── /my-rewards (Rewards)             [Student, Teacher, Admin, Org B Admin]
│   ├── /timesheet (Weekly Timesheet)     [Teacher, Staff, Accountant, Admin, Branch Admin, Org B Admin]
│   ├── /my-performance/employee          [Admin, Branch Admin, Teacher, Staff, Org B Admin]
│   ├── /my-performance/task              [Admin, Staff, Teacher, Org B Admin]
│   ├── /foodcourt (Cafeteria)            [Universal]
│   ├── /hostel/hostel-rooms              [Admin, Student, Staff, Org B Admin]
│   ├── /transport (Fleet & Routes)       [Admin, Branch Admin, Parent, Staff, Org B Admin]
│   ├── /sports (Tournaments & Teams)     [Universal]
│   ├── /support (Helpdesk)               [Universal]
│   └── /chat (Messaging)                 [Universal]
└── Administration
    └── /users (User Directory)           [Admin, Branch Admin, Org B Admin ONLY]
                                          (Restricted for: Teacher, Student, Parent)
```

---

## 4. Verification Evidence & Screenshot Inventory

All automated browser checks were executed using headless Chrome and verified:

| Evidence File | Verification Scope | Status |
|---|---|---|
| `mock-backend/qa-screenshots/00_login_screen_role_selector.png` | Login Screen with real login form + 7 Demo Persona Cards | **PASS** |
| `mock-backend/qa-screenshots/00_login_route_explorer_modal.png` | Role Route Explorer Modal showing permitted vs restricted routes | **PASS** |
| `mock-backend/qa-screenshots/00_role_landing_admin.png` | Admin login landing on `http://localhost:8081/` (Dashboard) | **PASS** |
| `mock-backend/qa-screenshots/00_role_landing_branch_admin.png` | Branch Admin login landing on `http://localhost:8081/` (Branch 1) | **PASS** |
| `mock-backend/qa-screenshots/00_role_landing_teacher.png` | Teacher login landing on `http://localhost:8081/academics/staff-timetable` | **PASS** |
| `mock-backend/qa-screenshots/00_role_landing_student.png` | Student login landing on `http://localhost:8081/academics/class-timetable` | **PASS** |
| `mock-backend/qa-screenshots/00_role_landing_parent.png` | Parent login landing on `http://localhost:8081/finance/student-fee-list` | **PASS** |
| `mock-backend/qa-screenshots/00_role_landing_accountant.png` | Accountant login landing on `http://localhost:8081/finance/expenses-dashboard` | **PASS** |
| `mock-backend/qa-screenshots/00_role_landing_org_b_admin.png` | Org B Admin login landing on `http://localhost:8081/` (Tenant B) | **PASS** |

---

## 5. Full Quality Gate & Test Results

| Test Gate | Target Command | Result |
|---|---|---|
| **TypeScript Compiler** | `npx tsc --noEmit` | **0 errors (100% clean)** |
| **Mock Backend Full Suite** | `npm run mock:test` | **229 / 229 passed** |
| **Live Daemon Endpoints** | `node mock-backend/test-live-suite.js` | **120 / 120 passed** |
| **Login Role Selector Automation** | `node mock-backend/test-login-role-selector.js` | **All 7 personas passed** |
| **Production Backend Intact** | `git status` | **Untouched** |

---

## 6. Files Modified & Created

1. **[screens/auth/LoginScreen.tsx](file:///d:/projects/github-sunilkumar029\school-api-v1\screens\auth\LoginScreen.tsx):**
   - Added `Explore Demo Access` section with all 7 persona cards.
   - Added inline loading indicators and duplicate click prevention.
   - Integrated `RoleRouteExplorer` modal.
   - Added testIDs for automated QA.
2. **[components/RoleRouteExplorer.tsx](file:///d:/projects/github-sunilkumar029\school-api-v1\components\RoleRouteExplorer.tsx):**
   - Created reusable Route Explorer modal with search, category filtering, permitted/restricted statistics, and direct navigation.
3. **[components/MockPreviewIndicator.tsx](file:///d:/projects/github-sunilkumar029\school-api-v1\components\MockPreviewIndicator.tsx):**
   - Added "🗺️ Browse Permitted Routes" action.
   - Added "🚪 Return to Demo Role Selector" action.
   - Enhanced persona switcher with active role banner and direct route mapping.
4. **[contexts/mockPreviewBootstrap.ts](file:///d:/projects/github-sunilkumar029\school-api-v1\contexts\mockPreviewBootstrap.ts):**
   - Updated all 7 persona configurations with exact names, roles, default landing routes, and accessible summaries.
   - Added `getMockPreviewMode()` supporting both `'selector'` (default) and `'auto'`.
   - Added `returnToDemoRoleSelector()`.
5. **[mock-backend/auth-preview/mock-personas.js](file:///d:/projects/github-sunilkumar029\school-api-v1\mock-backend\auth-preview\mock-personas.js):**
   - Synchronized persona records and added flexible ID aliases in `getPersonaById`.
6. **[mock-backend/test-login-role-selector.js](file:///d:/projects/github-sunilkumar029\school-api-v1\mock-backend\test-login-role-selector.js):**
   - Automated end-to-end browser test script verifying login screen selector, modal, and role transitions.

---

## 7. How to Use & Verify

1. Open `http://localhost:8081/auth/login` in your browser.
2. Under **⚡ Explore Demo Access**, choose any of the 7 personas:
   - Tap **"🗺️ Routes"** to view that role's permitted and restricted routes.
   - Tap **"Preview as [Role]"** to immediately enter the application in that persona's context.
3. While inside the authenticated application:
   - Tap the floating **⚡ [ROLE]** indicator in the bottom-right corner to open the persona switcher drawer.
   - Tap **"🗺️ Browse Permitted Routes"** to jump directly to any permitted screen.
   - Tap **"🚪 Return to Demo Selector"** to log out and choose another persona from the login screen.
