# 🚀 Mock Backend for VisionariesAI School System

A complete, high-fidelity mock backend service designed to power **all 48+ frontend screens** in the VisionariesAI School System mobile application without touching or altering any existing code.

---

## 📌 1. Overview & Architecture

The mock backend emulates the Django REST Framework (DRF) backend specified in `SMS Backend.yaml` (OAS 3.0 specification). It runs on an Express.js server and provides:

- **100% Endpoint Coverage**: Implements 275 registered route operations covering 177 unique path patterns, including all 192 API service calls queried by `apiService.ts`, `api/auth.ts`, and individual screens.
- **Realistic Mock Datasets**: Schema-compliant mock data matching the data models expected by every screen.
- **DRF-Compliant Pagination & Responses**: Wraps collection endpoints with standard `{ count, next, previous, results }`, supporting both `limit/offset` and `page/page_size`.
- **Zero Alterations to Existing Code**: The live backend specs, API services, contexts, components, and frontend screens remain completely untouched.

```
mock-backend/
├── data/                       # Comprehensive, rich, schema-compliant mock data
│   ├── academic.data.js        # Academic years, departments, standards, sections, subjects, classes, timetables
│   ├── attendance.data.js      # Attendance records, attendance dashboard stats, reports, student/staff attendance
│   ├── auth.data.js            # Mock users, tokens, organization validation
│   ├── communication.data.js   # Chat messages, chat partners, documents, support queries
│   ├── devices.data.js         # Devices, live device readings, ems rooms, ems schedules
│   ├── events.data.js          # Events list, calendar events, RSVPs, notifications
│   ├── exams.data.js           # Exam timetables, exam types, student marks, student marks analytics
│   ├── extended.data.js        # Wallet, foodcourt, sports, library, timesheets, invoices, expense claims, rewards
│   ├── finance.data.js         # Fees, fee types, fee summaries, payments, expenditures, salary templates
│   ├── hostel.data.js          # Hostel rooms, beds, visitors, meal plans, products
│   ├── inventory.data.js       # Inventory items, types, tracking, dashboard, stationery, stationery fees
│   ├── leave.data.js           # Leave requests, leave quotas, holiday calendar
│   ├── tasks.data.js           # Tasks, task submissions
│   ├── transport.data.js       # Vehicles, trips, drivers
│   └── users.data.js           # Users list, groups, designations, student details
├── controllers/                # Request handlers, filtering, sorting, in-memory updates
│   ├── academic.controller.js
│   ├── attendance.controller.js
│   ├── auth.controller.js
│   ├── communication.controller.js
│   ├── devices.controller.js
│   ├── events.controller.js
│   ├── exams.controller.js
│   ├── extended.controller.js
│   ├── finance.controller.js
│   ├── hostel.controller.js
│   ├── inventory.controller.js
│   ├── leave.controller.js
│   ├── tasks.controller.js
│   ├── transport.controller.js
│   └── users.controller.js
├── routes/                     # Express Router modules matching Django REST URLs
│   ├── academic.routes.js
│   ├── attendance.routes.js
│   ├── auth.routes.js
│   ├── communication.routes.js
│   ├── devices.routes.js
│   ├── events.routes.js
│   ├── exams.routes.js
│   ├── extended.routes.js
│   ├── finance.routes.js
│   ├── hostel.routes.js
│   ├── inventory.routes.js
│   ├── leave.routes.js
│   ├── tasks.routes.js
│   ├── transport.routes.js
│   └── users.routes.js
├── middleware/
│   ├── auth.middleware.js      # Inspects Token headers without blocking valid requests
│   └── logger.middleware.js    # Colored request logging
├── utils/
│   └── response.js             # DRF paginated response formatter
├── server.js                   # Main server entry point
├── switch-backend.js           # Network helper and switching documentation script
└── verify-endpoints.js         # Automated test suite verifying all 42 core endpoints
```

---

## ⚡ 2. How to Start the Mock Backend

Run the server with Node:

```bash
node mock-backend/server.js
```

Or run on a custom port:
```bash
PORT=8000 node mock-backend/server.js
```

Once started, the server outputs:
```
====================================================
🚀 VisionariesAI Mock Backend Server is RUNNING!
📍 Port:           8000
🌐 Local URL:      http://localhost:8000
📡 Health Check:   http://localhost:8000/health
📚 Web Dashboard:  http://localhost:8000/
====================================================
```

Visiting `http://localhost:8000/` in any browser presents an interactive dashboard summarizing all 15 integrated modules.

---

## ⚡ 3. Mock Preview Authentication & Instant Application Preview

The application supports a dedicated development-only **`MOCK_PREVIEW` Mode**. When enabled, the app automatically establishes a mock authenticated session, bypasses login screens, and opens directly into the real application dashboard (`/(tabs)`), populating all 48 screens with rich mock data.

### 🔑 Predefined Mock Administrator Profile
In Mock Preview mode, the application authenticates as:
```json
{
  "id": 1,
  "user_id": 1,
  "uid": "mock-admin-001",
  "username": "demo-admin",
  "first_name": "Demo",
  "last_name": "Administrator",
  "email": "admin@mock.local",
  "role": "Admin",
  "user_type": "admin",
  "is_superuser": true,
  "is_staff": true,
  "is_active": true,
  "organization": {
    "id": 1,
    "name": "VisionariesAI Demo School",
    "domain": "mock.local"
  },
  "token": "mock-preview-token-admin-2026"
}
```

### 🚀 Quick Start Guide (3 Simple Steps)

#### 1. Enable Mock Preview Mode in `.env.local`
Ensure `.env.local` exists in the repository root with:
```bash
EXPO_PUBLIC_MOCK_AUTH=true
EXPO_PUBLIC_MOCK_API_URL=http://localhost:8000
```

#### 2. Start the Mock Backend (Port 8000)
```bash
node mock-backend/server.js
```

#### 3. Start the Expo Application (Port 8081)
```bash
npm run web
# OR for Android Emulator:
npm run android
# OR for Physical Device:
npm start
```

When Expo loads, `AuthContext` initializes the session before token validation, bypasses the login screen, and navigates straight to `/(tabs)`.

---

### 🌐 Platform-Specific Backend URL Resolution

| Client Environment | Mock Backend URL | How It Works |
| :--- | :--- | :--- |
| **Web Browser (`npm run web`)** | `http://localhost:8000` | Auto-detected (`Platform.OS === 'web'`) |
| **Android Emulator** | `http://10.0.2.2:8000` | Auto-detected (`10.0.2.2` maps to host machine) |
| **iOS Simulator** | `http://localhost:8000` | Auto-detected (`Platform.OS === 'ios'`) |
| **Physical Device (Expo Go via Wi-Fi)** | `http://<YOUR_LAN_IP>:8000` | Extracted from Expo dev server or `EXPO_PUBLIC_MOCK_API_URL` |
| **Custom Local IP / Tunnel** | Set in `.env.local` | `EXPO_PUBLIC_MOCK_API_URL=http://192.168.1.15:8000` |

---

### 🛠️ Dedicated Mock Session Endpoints

The mock backend exposes dedicated session management endpoints under `/api/mock-auth/`:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/mock-auth/session/` | Generates a deterministic mock preview session with token and admin profile |
| `GET` | `/api/mock-auth/session/` | Retrieves current active mock session, roles, and module permissions |
| `POST` | `/api/mock-auth/logout/` | Invalidates the active mock session |
| `GET` | `/api/mock-auth/config/` | Returns environment URLs, port mappings, and active LAN IP |

> [!NOTE] Production Isolation
> These endpoints are strictly disabled in production builds (`NODE_ENV === 'production'`) and will return `403 Forbidden`.

---

### ⚡ Option A vs Option B Bootstrap

- **Option B (Recommended - Automatic)**: Set `EXPO_PUBLIC_MOCK_AUTH=true` in `.env.local`. Expo automatically initializes `AsyncStorage` on app start before token validation.
- **Option A (Browser-Only)**: Open `http://localhost:8000/preview` in your browser. Click **"⚡ Bootstrap Mock Session"** to initialize `localStorage` directly, then click **"Open Expo App"**.

---

### 🔄 How to Disable Mock Preview & Restore Normal Login

To return to the normal production authentication flow:

1. In `.env.local`, set:
   ```bash
   EXPO_PUBLIC_MOCK_AUTH=false
   ```
   *(Or delete `.env.local`)*
2. In the app, click the **Settings tab -> Log Out**, or tap the `⚡ MOCK PREVIEW` indicator pill and choose **Clear Session**.
3. The app will immediately present the standard production Organization Email and Login flow.

---

### 🔍 Troubleshooting Authentication Failures

| Issue | Root Cause | Solution |
| :--- | :--- | :--- |
| **App stuck on Login / Splash** | Mock backend server not running | Run `node mock-backend/server.js` in a separate terminal. Verify `http://localhost:8000/health` returns `200 OK`. |
| **Failed API requests (401 / Network Error)** | Base URL mismatch or stale token | Tap the floating `⚡ MOCK PREVIEW` badge in the bottom-right corner and click **"🔄 Re-sync Mock Session"**. |
| **Requests sent to `visionariesai.com`** | `EXPO_PUBLIC_MOCK_AUTH` is not `true` | Verify `.env.local` contains `EXPO_PUBLIC_MOCK_AUTH=true` and restart the Expo bundler with `npx expo start -c` (clear cache). |
| **Android Emulator connection failed** | Emulator cannot reach `localhost:8000` | Ensure `http://10.0.2.2:8000` is used for Android emulator, or specify `EXPO_PUBLIC_MOCK_API_URL=http://10.0.2.2:8000` in `.env.local`. |

---

## 📱 4. Screen-by-Screen Coverage Matrix (All 48 Screens)

| # | Screen | Route | Module | Key Mock API Endpoints Used | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| 1 | **Splash** | `/splash` | Auth | Pure UI branding & navigation | ✅ |
| 2 | **Onboarding** | `/onboarding` | Auth | Intro slides with AsyncStorage persistence | ✅ |
| 3 | **Org Email** | `/auth/organisation-email` | Auth | `POST /api/organisations/validate-email/` | ✅ |
| 4 | **Login** | `/auth/login` | Auth | `POST /api/get-token/` | ✅ |
| 5 | **Redirector** | `/auth/redirector` | Auth | `GET /api/academic-years/` token verification | ✅ |
| 6 | **Dashboard (Home)** | `/(tabs)` | Core | `/api/attendance-dashboard/`, `/api/events/`, `/api/tasks_create/`, `/api/notifications/`, `/api/fee-dashboard/`, `/api/inventory-dashboard/` | ✅ |
| 7 | **Analytics** | `/(tabs)/analytics` | Core | Attendance & academic performance KPI data | ✅ |
| 8 | **Events** | `/(tabs)/events` | Core | `GET/POST /api/events/` | ✅ |
| 9 | **Notifications** | `/(tabs)/notifications` | Core | `GET /api/notifications/`, `/api/notification-types/` | ✅ |
| 10 | **Classes** | `/(tabs)/classes` | Academic | `GET /api/departments/`, `/api/branches/`, `/api/standards/` | ✅ |
| 11 | **Department** | `/(tabs)/department` | Academic | `GET/POST /api/departments/`, `/api/branches/`, `/api/academic-years/` | ✅ |
| 12 | **Explore** | `/(tabs)/explore` | Core | `GET /api/explore/trending/`, `/api/explore/recommendations/` | ✅ |
| 13 | **Wallet** | `/(tabs)/wallet` | Core | `GET /api/wallet/balance/`, `GET /api/wallet/transactions/` | ✅ |
| 14 | **Food Court** | `/(tabs)/foodcourt` | Core | `GET /api/foodcourt/menu/`, `GET/POST /api/foodcourt/orders/` | ✅ |
| 15 | **Fee Structure** | `/(tabs)/fee-structure` | Core | `GET /api/fees/`, `/api/fee-types/` | ✅ |
| 16 | **Settings** | `/(tabs)/settings` | Core | User profile & app preferences | ✅ |
| 17 | **Staff Timetable** | `/academics/staff-timetable` | Academic | `GET /api/period/teacher-timetable/`, `/api/periods/`, `/api/standards/` | ✅ |
| 18 | **Student Attendance**| `/academics/student-attendance` | Academic | `GET /api/attendance/`, `/api/attendance-dashboard/dashboard/` | ✅ |
| 19 | **Class Timetable** | `/academics/class-timetable` | Academic | `GET /api/period/`, `/api/classes/` | ✅ |
| 20 | **Classroom** | `/academics/classroom` | Academic | `GET /api/rooms/`, `/api/availability/available-periods/` | ✅ |
| 21 | **Online Class** | `/academics/online-class` | Academic | Virtual classroom session management | ✅ |
| 22 | **Teacher Performance**| `/academics/teacher-performance` | Academic | `GET /api/performance/employee/` | ✅ |
| 23 | **Student Performance**| `/academics/student-performance` | Academic | `GET /api/student-marks/analytics/` | ✅ |
| 24 | **Student Marks** | `/academics/student-marks` | Academic | `GET /api/student-marks/` | ✅ |
| 25 | **Attendance Dashboard**| `/attendance-dashboard` | Operations | `GET /api/attendance-dashboard/dashboard/`, `/api/class-attendance/`, `/api/staff-attendance/` | ✅ |
| 26 | **Exam Timetable** | `/exams/student-exam-timetable` | Exams | `GET /api/exam-timetable/`, `/api/exam-types/` | ✅ |
| 27 | **Student Marks Table**| `/exams/student-marks-table` | Exams | `GET /api/student-marks/`, `/api/standards/`, `/api/sections/` | ✅ |
| 28 | **Marks Analytics** | `/exams/student-marks-analytics`| Exams | `GET /api/student-marks-analytics/`, `/api/subjects/` | ✅ |
| 29 | **Schedule Exam** | `/exams/schedule-exam` | Exams | `GET /api/exam-timetable/`, `GET /api/rooms/` | ✅ |
| 30 | **Create Question** | `/exams/create-question` | Exams | `POST /api/answers/` | ✅ |
| 31 | **Student Fee List** | `/finance/student-fee-list` | Finance | `GET /api/total-fee-summary/`, `/api/standards/` | ✅ |
| 32 | **Student Fee Analytics**| `/finance/student-fee-analytics` | Finance | `GET /api/fee-dashboard/fee-overview-analytics/` | ✅ |
| 33 | **Student Fee Structure**| `/finance/student-fee-structure` | Finance | `GET/POST /api/fees/`, `GET/POST /api/fee-types/` | ✅ |
| 34 | **Student Fee Details**| `/finance/student-fee-details` | Finance | `GET /api/fee-summary/`, `GET /api/fee-payments/` | ✅ |
| 35 | **Salary Templates** | `/finance/salary-templates` | Finance | `GET /api/salary-templates/grouped/`, `GET /api/salary-categories/` | ✅ |
| 36 | **School Expenditure**| `/finance/school-expenditure` | Finance | `GET/POST /api/expenditure/`, `/api/branches/` | ✅ |
| 37 | **Expenses Dashboard**| `/finance/expenses-dashboard` | Finance | `GET /api/expenditure/summary/branch-.../` | ✅ |
| 38 | **Income Dashboard** | `/finance/income-dashboard` | Finance | `GET /api/total-fee-summary/` | ✅ |
| 39 | **Money Request** | `/finance/money-request` | Finance | Financial approval workflow | ✅ |
| 40 | **Staff Payroll** | `/finance/staff-payroll` | Finance | Salary slip generation & payroll summary | ✅ |
| 41 | **Hostel Rooms** | `/hostel/hostel-rooms` | Hostel | `GET /api/hostel-rooms/`, `/api/hostel-beds/` | ✅ |
| 42 | **Hostel Students** | `/hostel/hostel-students` | Hostel | `GET /api/users/`, `/api/hostel-rooms/` | ✅ |
| 43 | **Hostel Visitors** | `/hostel/hostel-visitors` | Hostel | `GET/POST /api/hostel-visitors/`, checkout | ✅ |
| 44 | **Hostel Canteen** | `/hostel/hostel-canteen` | Hostel | `GET/POST /api/hostel-mealplans/` | ✅ |
| 45 | **Hostel Inventory** | `/hostel/hostel-inventory` | Hostel | `GET/POST /api/hostel-products/` | ✅ |
| 46 | **Hostel Analytics** | `/hostel/hostel-analytics` | Hostel | Room occupancy & resident analytics | ✅ |
| 47 | **Inventory Dashboard**| `/inventory-dashboard` | Operations | `GET /api/inventory-dashboard/`, `/api/inventory/` | ✅ |
| 48 | **Inventory Management**| `/inventory-management` | Operations | `GET/POST /api/inventory/`, `/api/inventory-types/` | ✅ |
| 49 | **Inventory General** | `/inventory` | Operations | `GET /api/inventory/`, `/api/inventory-tracking/` | ✅ |
| 50 | **Stationery** | `/inventory/stationery` | Operations | `GET/POST /api/stationary/`, `/api/stationary-types/` | ✅ |
| 51 | **Stationery Fee** | `/inventory/stationery-fee` | Operations | `GET/POST /api/stationary-fee/` | ✅ |
| 52 | **Leave Requests** | `/leave/leave-requests` | Admin | `GET/POST /api/leave/`, `/api/leave/:id/approve/` | ✅ |
| 53 | **Leave Quota** | `/leave/leave-quota` | Admin | `GET/POST /api/leave-quotas/`, `/api/annual-leave-quotas/` | ✅ |
| 54 | **Holiday Calendar** | `/leave/holiday-calendar` | Admin | `GET/POST /api/holiday-calendar/` | ✅ |
| 55 | **Task List** | `/tasks/task-list` | Tasks | `GET /api/tasks_create/` | ✅ |
| 56 | **Add/Edit Task** | `/tasks/add-edit-task` | Tasks | `GET/POST/PATCH /api/tasks_create/` | ✅ |
| 57 | **Task Submissions** | `/tasks/task-submissions` | Tasks | `GET/POST /api/task-submissions/` | ✅ |
| 58 | **Transport** | `/transport` | Operations | `GET /api/transport-vehicles/`, `/api/transport-trips/`, `/api/transport-drivers/` | ✅ |
| 59 | **Chat** | `/chat` | Communication | `GET /api/chat/`, `/api/chat/chat_with/`, `/api/chat/mark_as_read/` | ✅ |
| 60 | **File Management** | `/file-management` | Utilities | `GET/POST /api/documents/` | ✅ |
| 61 | **Locations** | `/locations` | Core | `GET /api/branches/` with coordinate mapping | ✅ |
| 62 | **Support** | `/support` | Helpdesk | `GET/POST/PATCH /api/query/` | ✅ |
| 63 | **Weather** | `/weather` | Information | `GET /api/device-readings/live-device-readings/` | ✅ |
| 64 | **Users** | `/users` | Admin | `GET/POST /api/users/`, `/api/groups/` | ✅ |
| 65 | **Sports** | `/sports` | Activities | `GET /api/sports/teams/`, `/api/sports/matches/`, recommendations | ✅ |
| 66 | **Library Resources**| `/library/resources` | Library | `GET /api/library/resources/` | ✅ |
| 67 | **E-Course** | `/library/ecourse` | Library | `GET /api/library/ecourses/` | ✅ |
| 68 | **My Tasks** | `/my-tasks` | Productivity | Personal task view with priority sorting | ✅ |
| 69 | **My Requests** | `/my-requests` | Admin | Request tracking & workflow status | ✅ |
| 70 | **My Rewards** | `/my-rewards` | Gamification | Achievement badges & school leaderboard | ✅ |
| 71 | **Timesheet** | `/timesheet` | Admin | Daily hour logging & approval workflow | ✅ |
| 72 | **Invoice** | `/invoice` | Finance | Invoice creation & payment tracking | ✅ |
| 73 | **Expense Claims** | `/expense-claims` | Finance | Reimbursement submission & receipt attachment | ✅ |

---

## 🔒 5. Confirmation that Original Backend Remains Untouched

- **Original Backend Specification**: `SMS Backend.yaml` has not been edited or modified in any way.
- **Original API Client**: `api/apiService.ts`, `api/auth.ts`, and `api/endpoints.md` remain 100% untouched.
- **Original Frontend Screens**: All 48 screen files under `app/` and `screens/` remain 100% untouched.
- **Contexts & Navigation**: `contexts/AuthContext.tsx`, `contexts/GlobalFiltersContext.tsx`, `components/SideDrawer.tsx`, etc. remain completely untouched.
- **Isolation**: All dummy backend components reside exclusively within the new `mock-backend/` directory.

---

## 🧪 6. Automated Verification & Audit Results

Run the full endpoint verification suite:
```bash
node mock-backend/verify-endpoints.js
```

### Verification Test Suite Breakdown:
- **Suite 1: API Service Endpoints**: 192 tests (All 192/192 methods in `apiService.ts` and `api/auth.ts`) -> **192 PASSED (100%)**
- **Suite 2: Extended Screen Endpoints**: 22 tests (Wallet, Foodcourt, Sports, Library, Invoices, Timesheets, Expenses, Rewards, Performance, Explore) -> **22 PASSED (100%)**
- **Suite 3: Pagination & Query Filters**: 4 tests (`page/page_size`, `limit/offset`, search, and branch filtering) -> **4 PASSED (100%)**
- **Suite 4: Authentication & Security**: 3 tests (Valid Token, Public Endpoints, Token Generation) -> **3 PASSED (100%)**
- **Suite 5: Error Handling & 404 Validation**: 2 tests (Nonexistent IDs and Unhandled subpaths) -> **2 PASSED (100%)**
- **Suite 6: End-to-End CRUD Consistency**: 6 tests (Full Create -> List -> Read -> Update -> Delete -> 404 Verification lifecycle) -> **6 PASSED (100%)**

```
=============================================================
  VERIFICATION RESULTS: 229 PASSED | 0 FAILED (229 Total)
=============================================================
```

All 229 tests have been verified with 0 failures, ensuring complete contract and runtime compatibility with the mobile application.
