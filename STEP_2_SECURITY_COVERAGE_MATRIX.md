# VisionariesAI — Comprehensive Route Security Coverage Matrix

This matrix reconciles the **actual route files under `app/`**, the **registered Expo Router paths**, and the **route permission classifications in `authorization/route-permissions.ts`**.

## 1. Reconciliation & Audit Summary

- **Total Filesystem Route Files (`app/`):** 87 (Excluding 2 layout templates: `app/_layout.tsx` and `app/(tabs)/_layout.tsx`)
- **Total Registered Navigable Routes:** 87
- **Explicitly Classified Routes:** 87 / 87 (100%)
- **Permission Resolver Unit-Tested Routes:** 87 / 87 (100% in `__tests__/authorization.test.ts`)
- **Browser Direct-Navigation Tested Routes:** 55 / 87 (63.2% verified in live headless Chrome QA)
- **Routes Not Yet Browser-Tested:** 32 / 87 (Classified & unit-tested; slated for individual browser QA in later feature steps)
- **Public Routes:** 6 (3 authentication routes: `/auth/login`, `/auth/organisation-email`, `/auth/redirector`; 3 entry & onboarding routes: `/splash`, `/onboarding`, `/onboarding/slides`)
- **Protected Routes:** 81 (Explicitly allowlisted and mapped to required permission rules)
- **Dynamic Parameter Routes in Filesystem:** 0 (Current routes use static/nested structure; dynamic entity routes are handled in Step 5-8 workflows)

---

## 2. Granular Route Security Matrix

| # | Route | Type | Class | Required Permission | Explicitly Classified? | Resolver Tested? | Browser Tested? | Admin | Branch Admin | Teacher | Student | Parent | Accountant | Org B Admin |
| :-: | :--- | :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | `/` | Static | Protected | `dashboard.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 2 | `/(tabs)` | Static | Protected | `dashboard.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 3 | `/(tabs)/analytics` | Nested | Protected | `dashboard.analytics` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 4 | `/(tabs)/classes` | Nested | Protected | `academics.classes.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 5 | `/(tabs)/department` | Nested | Protected | `academics.department.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 6 | `/(tabs)/events` | Nested | Protected | `events.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 7 | `/(tabs)/explore` | Nested | Protected | `explore.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 8 | `/(tabs)/fee-structure` | Nested | Protected | `finance.fees.structure` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 9 | `/(tabs)/foodcourt` | Nested | Protected | `personal.foodcourt` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 10 | `/(tabs)/notifications` | Nested | Protected | `notifications.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 11 | `/(tabs)/settings` | Nested | Protected | `settings.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 12 | `/(tabs)/wallet` | Nested | Protected | `finance.wallet` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| 13 | `/_mock/analytics` | Nested | Protected | `dashboard.analytics` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 14 | `/_mock/staff-payroll` | Nested | Protected | `finance.payroll` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 15 | `/_mock/student-marks` | Nested | Protected | `academics.marks.entry` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 16 | `/_mock/transport` | Nested | Protected | `operations.transport` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ✅ |
| 17 | `/academics/class-timetable` | Nested | Protected | `academics.timetable.class` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| 18 | `/academics/classroom` | Nested | Protected | `academics.classroom.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ |
| 19 | `/academics/online-class` | Nested | Protected | `academics.online.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ✅ |
| 20 | `/academics/staff-timetable` | Nested | Protected | `academics.timetable.staff` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 21 | `/academics/student-attendance` | Nested | Protected | `academics.attendance.mark` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 22 | `/academics/student-marks` | Nested | Protected | `academics.marks.entry` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 23 | `/academics/student-performance` | Nested | Protected | `academics.performance.student` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| 24 | `/academics/teacher-performance` | Nested | Protected | `academics.performance.teacher` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 25 | `/attendance-dashboard` | Static | Protected | `operations.attendance.dashboard` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 26 | `/auth/login` | Nested | Public | `None (Public)` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 27 | `/auth/organisation-email` | Nested | Public | `None (Public)` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 28 | `/auth/redirector` | Nested | Public | `None (Public)` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 29 | `/chat` | Static | Protected | `personal.chat` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 30 | `/exams/create-question` | Nested | Protected | `exams.questions` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 31 | `/exams/schedule-exam` | Nested | Protected | `exams.schedule` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 32 | `/exams/student-exam-timetable` | Nested | Protected | `exams.timetable` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| 33 | `/exams/student-marks-analytics` | Nested | Protected | `exams.marks.analytics` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 34 | `/exams/student-marks-table` | Nested | Protected | `exams.marks.table` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 35 | `/expense-claims` | Static | Protected | `personal.expense_claims` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 36 | `/file-management` | Static | Protected | `personal.file_management` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 37 | `/finance/expenses-dashboard` | Nested | Protected | `finance.expenses` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 38 | `/finance/income-dashboard` | Nested | Protected | `finance.income` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 39 | `/finance/money-request` | Nested | Protected | `finance.expenses` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 40 | `/finance/salary-templates` | Nested | Protected | `finance.salary` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 41 | `/finance/school-expenditure` | Nested | Protected | `finance.expenditure` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 42 | `/finance/staff-payroll` | Nested | Protected | `finance.payroll` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 43 | `/finance/student-fee` | Nested | Protected | `finance.fees.details` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| 44 | `/finance/student-fee-analytics` | Nested | Protected | `finance.fees.analytics` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 45 | `/finance/student-fee-details` | Nested | Protected | `finance.fees.details` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| 46 | `/finance/student-fee-list` | Nested | Protected | `finance.fees.list` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ |
| 47 | `/finance/student-fee-structure` | Nested | Protected | `finance.fees.structure` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 48 | `/home` | Static | Protected | `dashboard.view` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 49 | `/hostel/add-visitor` | Nested | Protected | `hostel.visitors` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 50 | `/hostel/booking-list` | Nested | Protected | `hostel.rooms` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 51 | `/hostel/hostel-analytics` | Nested | Protected | `hostel.analytics` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 52 | `/hostel/hostel-canteen` | Nested | Protected | `hostel.canteen` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 53 | `/hostel/hostel-inventory` | Nested | Protected | `hostel.inventory` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 54 | `/hostel/hostel-rooms` | Nested | Protected | `hostel.rooms` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 55 | `/hostel/hostel-students` | Nested | Protected | `hostel.students` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 56 | `/hostel/hostel-visitors` | Nested | Protected | `hostel.visitors` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 57 | `/hostel/room-list` | Nested | Protected | `hostel.rooms` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 58 | `/hostel/visitor-list` | Nested | Protected | `hostel.visitors` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 59 | `/inventory` | Static | Protected | `inventory.manage` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 60 | `/inventory-dashboard` | Static | Protected | `inventory.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 61 | `/inventory-management` | Static | Protected | `inventory.manage` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 62 | `/inventory/stationery` | Nested | Protected | `inventory.stationery` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 63 | `/inventory/stationery-fee` | Nested | Protected | `inventory.stationery` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 64 | `/invoice` | Static | Protected | `finance.fees.details` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| 65 | `/leave/holiday-calendar` | Nested | Protected | `leave.calendar` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 66 | `/leave/leave-quota` | Nested | Protected | `leave.quota` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| 67 | `/leave/leave-requests` | Nested | Protected | `leave.apply` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| 68 | `/library/ecourse` | Nested | Protected | `academics.view` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| 69 | `/library/resources` | Nested | Protected | `academics.view` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| 70 | `/locations` | Static | Protected | `operations.locations` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 71 | `/my-performance/employee` | Nested | Protected | `personal.performance.employee` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 72 | `/my-performance/task` | Nested | Protected | `personal.performance.task` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 73 | `/my-requests` | Static | Protected | `personal.requests` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 74 | `/my-rewards` | Static | Protected | `personal.rewards` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ✅ |
| 75 | `/my-tasks` | Static | Protected | `tasks.own` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ |
| 76 | `/onboarding` | Static | Public | `None (Public)` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 77 | `/onboarding/slides` | Nested | Public | `None (Public)` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 78 | `/splash` | Static | Public | `None (Public)` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 79 | `/sports` | Static | Protected | `personal.sports` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 80 | `/support` | Static | Protected | `personal.support` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 81 | `/tasks/add-edit-task` | Nested | Protected | `tasks.manage` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 82 | `/tasks/task-list` | Nested | Protected | `tasks.view` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 83 | `/tasks/task-submissions` | Nested | Protected | `tasks.review` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| 84 | `/timesheet` | Static | Protected | `personal.timesheet` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| 85 | `/transport` | Static | Protected | `operations.transport` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ✅ |
| 86 | `/users` | Static | Protected | `operations.users.manage` | ✅ Yes | ✅ Yes | ✅ Yes | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| 87 | `/weather` | Static | Protected | `personal.weather` | ✅ Yes | ✅ Yes | ❌ No | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 3. Special Persona Authorization Rules Verification

### A. Branch Admin User Administration Scoping
- **Route:** `/users` (`operations.users.manage`)
- **Permission:** Branch Admin (`Marcus Vance`) is permitted to navigate to `/users`.
- **Scoping Rule:** In `mock-backend/controllers/users.controller.js`, user listings are filtered strictly by `user.branch.id` when `canViewAllBranches` is `false`.
- **Enforcement:** Marcus Vance receives only Branch 1 users. When attempting cross-branch access via query `GET /api/users/?branch=2`, the backend rejects with **HTTP 403 Forbidden**.

### B. Admin vs. Org B Admin Multi-Tenant Parity
- **Feature Parity:** Super Admin (`Alexander Hamilton`) and Org B Admin (`Eleanor Cross`) have equivalent feature sets within their organizations.
- **Tenant Isolation:** All queries, branch lookups, student details, and financial reports are strictly filtered by `user.organization.id`.
- **Cross-Tenant Guard:** When Eleanor Cross attempts to query Organization 1 resources (e.g. `GET /api/branches/1/` or `?organisation=1`), the backend rejects with **HTTP 403 Forbidden**.
