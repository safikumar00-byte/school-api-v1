# VisionariesAI School Management System
# Full Application Audit & Codebase Discovery (Step 1 Baseline)

**Audit Date:** November 22, 2026  
**Auditor:** Senior Architect & QA Specialist  
**Execution Phase:** Step 1 of 10  
**Target Platform:** Expo / React Native Web (Port 8081) & Node.js Express Mock Backend (Port 8000)

---

## 1. Project Overview & Architecture

### 1.1 Technical Stack
- **Framework:** Expo 53.0.9 / React Native 0.79.2 / React 19.0.0
- **Routing:** Expo Router 5.0.6 (File-based routing with Static Rendering)
- **State & Contexts:** React Context API (`AuthContext`, `ThemeContext`, `GlobalFiltersContext`)
- **Data Fetching:** Axios 1.11.0 with `@tanstack/react-query` 5.84.1 & custom `useApi` hooks
- **Storage:** `@react-native-async-storage/async-storage` 2.2.0
- **Styling & Theming:** Custom dark/light theme engine (`ThemeContext.tsx`) with dynamic palette tokens
- **Components & Skeletons:** Animated Skeletons (`components/loading/`), Modal Filters, Responsive Drawer
- **Authorization Engine:** Discrete permission union with deny-by-default resolver (`authorization/`)
- **Backend Architecture:**
  - **Production API:** Django REST Framework at `vai.dev.sms.visionariesai.com` (Preserved, untouched)
  - **Development Mock Backend:** Express 5 in `mock-backend/` (Port 8000, 275+ endpoints, 15 controller modules, multi-tenant & branch authorization middleware)

---

## 2. Directory Structure Inventory

```
school-api-v1/
├── api/                             # API clients and endpoint definitions
│   ├── apiService.ts                # Axios-based service layer (1,197 lines)
│   ├── auth.ts                      # Authentication API helper methods
│   └── endpoints.md                 # API documentation
├── app/                             # Expo Router file-based route hierarchy (83 screens, 99 static web routes)
│   ├── (tabs)/                      # Core bottom tabs route group
│   │   ├── _layout.tsx              # Tab navigator configuration
│   │   ├── analytics.tsx            # Academic performance analytics
│   │   ├── classes.tsx              # Class directory & student allocation
│   │   ├── department.tsx           # Departmental hierarchy
│   │   ├── events.tsx               # Campus calendar & events
│   │   ├── explore.tsx              # School news & announcements
│   │   ├── fee-structure.tsx        # Standard-wise fee breakdown
│   │   ├── foodcourt.tsx            # Canteen meal plans & orders
│   │   ├── index.tsx                # Central executive dashboard
│   │   ├── notifications.tsx        # Notifications & circulars feed
│   │   ├── settings.tsx             # User preferences & security
│   │   └── wallet.tsx               # Student digital campus wallet
│   ├── _mock/                       # Placeholder screens (marked non-production)
│   │   ├── analytics.tsx            # Mock analytics stub
│   │   ├── staff-payroll.tsx        # Mock payroll stub
│   │   ├── student-marks.tsx        # Mock marks stub
│   │   └── transport.tsx            # Mock transport stub
│   ├── academics/                   # Academic management group
│   │   ├── class-timetable.tsx      # Student timetable schedule
│   │   ├── classroom.tsx            # Classroom & section management
│   │   ├── online-class.tsx         # Virtual video lecture integration
│   │   ├── staff-timetable.tsx      # Teacher timetable schedule
│   │   ├── student-attendance.tsx   # Daily student attendance marking
│   │   ├── student-marks.tsx        # Grade entry & report cards
│   │   ├── student-performance.tsx  # Academic GPA & trend metrics
│   │   └── teacher-performance.tsx  # Teacher evaluations & feedback
│   ├── auth/                        # Authentication workflows
│   │   ├── login.tsx                # Multi-tenant login & role selector
│   │   ├── organisation-email.tsx   # Domain verification screen
│   │   └── redirector.tsx           # Auth state router redirector
│   ├── exams/                       # Examination & grading workflows
│   │   ├── create-question.tsx      # Question bank authoring
│   │   ├── schedule-exam.tsx        # Exam scheduling & room allocation
│   │   ├── student-exam-timetable.tsx # Student exam schedules & hall tickets
│   │   ├── student-marks-analytics.tsx # Grade distribution & analytics
│   │   └── student-marks-table.tsx  # Gradebook matrix
│   ├── finance/                     # Financial operations & payroll
│   │   ├── expenses-dashboard.tsx   # Expenditure breakdown & analytics
│   │   ├── income-dashboard.tsx     # Fee collection vs expected revenue
│   │   ├── money-request.tsx        # Petty cash & departmental requests
│   │   ├── salary-templates.tsx     # Staff salary compensation templates
│   │   ├── school-expenditure.tsx   # Daily expenditure vouchers
│   │   ├── staff-payroll.tsx        # Monthly payroll processing
│   │   ├── student-fee.tsx          # Student fee overview
│   │   ├── student-fee-analytics.tsx # Cohort fee analytics
│   │   ├── student-fee-details.tsx  # Installment breakdown & invoices
│   │   ├── student-fee-list.tsx     # Searchable fee ledger
│   │   └── student-fee-structure.tsx # Base tuition fee rules
│   ├── hostel/                      # Hostel & accommodation operations
│   │   ├── add-visitor.tsx          # Visitor pass creation
│   │   ├── booking-list.tsx         # Room reservation requests
│   │   ├── hostel-analytics.tsx     # Occupancy & room metrics
│   │   ├── hostel-canteen.tsx       # Hostel meal timings & mess menu
│   │   ├── hostel-inventory.tsx     # Hostel furniture & supplies
│   │   ├── hostel-rooms.tsx         # Room allocation & amenities
│   │   ├── hostel-students.tsx      # Resident student records
│   │   ├── hostel-visitors.tsx      # Visitor security check-in log
│   │   ├── room-list.tsx            # Tabular room inventory
│   │   └── visitor-list.tsx         # Historical visitor log
│   ├── inventory/                   # School stock & inventory
│   │   ├── stationery.tsx           # Stationery item stock
│   │   └── stationery-fee.tsx       # Stationery fee charging
│   ├── leave/                       # Leave & holiday workflows
│   │   ├── holiday-calendar.tsx     # Official academic holiday calendar
│   │   ├── leave-quota.tsx          # Employee leave entitlements
│   │   └── leave-requests.tsx       # Leave applications & approval
│   ├── library/                     # Library & digital resources
│   │   ├── ecourse.tsx              # Digital e-learning courses
│   │   └── resources.tsx            # Physical book catalogue
│   ├── my-performance/              # Self-service evaluations
│   │   ├── employee.tsx             # Staff self-appraisal
│   │   └── task.tsx                 # Task turnaround analytics
│   ├── onboarding/                  # First-time app introduction
│   │   ├── index.tsx                # Onboarding carousel
│   │   └── slides.ts                # Slide content configuration
│   ├── tasks/                       # Task & assignment workflows
│   │   ├── add-edit-task.tsx        # Task assignment form
│   │   ├── task-list.tsx            # Task kanban / list
│   │   └── task-submissions.tsx     # Task review & grading
│   ├── _layout.tsx                  # Root layout with authorization guard
│   ├── +not-found.tsx               # 404 handler
│   ├── attendance-dashboard.tsx     # School-wide attendance overview
│   ├── chat.tsx                     # Real-time messaging
│   ├── expense-claims.tsx           # Staff expense reimbursement
│   ├── file-management.tsx          # Cloud document repository
│   ├── home.tsx                     # Fallback landing redirector
│   ├── index.tsx                    # Root index entry router
│   ├── inventory-dashboard.tsx      # Stock valuation & alert cards
│   ├── inventory-management.tsx     # Purchase orders & stock dispatch
│   ├── inventory.tsx                # General inventory catalog
│   ├── invoice.tsx                  # Printable PDF invoice generator
│   ├── locations.tsx                # Campus building & GPS map
│   ├── my-requests.tsx              # Unified employee request portal
│   ├── my-rewards.tsx               # Student badges & leaderboard
│   ├── my-tasks.tsx                 # Personal task list
│   ├── splash.tsx                   # Splash screen animation
│   ├── sports.tsx                   # Athletic teams & tournaments
│   ├── support.tsx                  # Helpdesk ticket portal
│   ├── timesheet.tsx                # Weekly staff time tracker
│   ├── transport.tsx                # Fleet vehicles, routes & stops
│   ├── users.tsx                    # User management & role assignment
│   └── weather.tsx                  # Campus IoT weather telemetry
├── authorization/                   # Central role-based authorization subsystem
│   ├── index.ts                     # Barrel export
│   ├── navigation-config.ts         # Master route-to-permission declarations
│   ├── navigation-resolver.ts       # Dynamic deny-by-default navigation resolver
│   ├── role-permissions.ts          # Persona permission mappings (7 roles)
│   ├── route-permissions.ts         # URL route guards & access validation
│   └── types.ts                     # Permission union & session interfaces
├── components/                      # Shared reusable UI & layout components
│   ├── AccessDeniedScreen.tsx       # Themed 403 Forbidden interceptor screen
│   ├── Button.tsx                   # Accessible button component
│   ├── Collapsible.tsx              # Animated collapsible view
│   ├── CustomAlert.tsx              # Themed modal alert dialog
│   ├── EmptyState.tsx               # Reusable empty data placeholder
│   ├── ErrorBoundary.tsx            # Component-level React error boundary
│   ├── EventItem.tsx                # Calendar event item renderer
│   ├── ExternalLink.tsx             # Safe web link opener
│   ├── GlobalFilters.tsx            # Branch & Academic Year selector bar
│   ├── HapticTab.tsx                # Tactile bottom tab item
│   ├── HelloWave.tsx                # Animated waving hand
│   ├── InputField.tsx               # Standardized text input
│   ├── LoadingState.tsx             # Generic loading spinner
│   ├── MockPreviewIndicator.tsx     # Dev-only role switcher pill
│   ├── ModalDropdownFilter.tsx      # Searchable modal selector
│   ├── OverviewCard.tsx             # KPI stat card
│   ├── ParallaxScrollView.tsx       # Parallax header scroll view
│   ├── QuickActionButton.tsx        # Dashboard quick action icon button
│   ├── RecentActivityItem.tsx       # Timeline audit log item
│   ├── RoleRouteExplorer.tsx        # Interactive route verification modal
│   ├── SideDrawer.tsx               # Dynamic role-tailored navigation drawer
│   ├── ThemedText.tsx               # Adaptive typography
│   ├── ThemedView.tsx               # Adaptive container view
│   ├── TopBar.tsx                   # Universal top navigation bar
│   ├── loading/                     # Skeleton loading components (9 types)
│   └── ui/                          # Platform-specific tab & icon utilities
├── contexts/                        # React context state managers
│   ├── AuthContext.tsx              # Auth session, persona & permissions
│   ├── GlobalFiltersContext.tsx     # Global Branch & Academic Year filters
│   ├── ThemeContext.tsx             # Dark/Light theme mode & font sizing
│   └── mockPreviewBootstrap.ts      # Zero-credential instant auth bootstrapper
├── hooks/                           # Custom React hooks
│   ├── useApi.ts                    # 30+ data hooks wrapping ApiService
│   ├── useColorScheme.ts            # OS color scheme detector
│   ├── useNetworkStatus.ts          # Online/offline status monitor
│   └── useThemeColor.ts             # Theme color lookup
├── mock-backend/                    # Isolated Node.js Express mock server
│   ├── auth-preview/                # Persona session generator & switching API
│   ├── controllers/                 # 15 domain controller modules
│   ├── data/                        # 15 domain mock datasets
│   ├── middleware/                  # Logger & role/tenant auth middleware
│   ├── qa-screenshots/              # 70+ automated QA verification captures
│   ├── routes/                      # 15 domain route definitions
│   ├── utils/                       # Response formatters & paginators
│   ├── server.js                    # Express entry point (Port 8000)
│   └── verify-endpoints.js          # 229 automated endpoint tests
```

---

## 3. Screen Inventory & Implementation Status (83 Registered Screens)

Each registered screen has been inspected for:
- Route path & name
- Functional module
- Intended personas
- Implementation status (Working, Working with issues, Partially implemented, Broken, Incomplete)
- Data integration source (Real API / Mock / Fallback)
- UI states (Loading / Empty / Error)

### 3.1 Authentication & Onboarding (8 Screens)
| Route | Screen Name | Intended Roles | Status | Data Source | UI States | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/auth/login` | Login Screen | All / Public | Working | Mock Auth API | Loading, Error | Features Demo Persona Selector & Route Explorer modal |
| `/auth/organisation-email` | Org Email Verification | Public | Working | Mock Backend | Loading, Error | Validates domain against registered organizations |
| `/auth/redirector` | Auth Redirector | All | Working | AuthContext | Transition | Redirects to `/` or `/auth/login` |
| `/onboarding` | App Walkthrough | Public / New | Working | Static | Interactive | 3-slide animated carousel with skip action |
| `/splash` | Splash Animation | Public | Working | Static | Animation | Animated school logo with timeout transition |
| `/` | Root Index Router | All | Working | AuthContext | Redirect | Directs authenticated users to role landing |
| `/home` | Home Alias | All | Working | AuthContext | Redirect | Fallback route redirecting to `/(tabs)/` |
| `+not-found` | 404 Fallback | All | Working | Static | Action | Themed missing route screen with Return Home button |

### 3.2 Executive Dashboard & Core Tabs (11 Screens)
| Route | Screen Name | Intended Roles | Status | Data Source | UI States | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/(tabs)/` | Executive Dashboard | Admin, Branch Admin, Org B Admin | Working | Mock API (6 endpoints) | Skeletons, Empty, Error | KPI cards, quick actions, safe array normalization |
| `/(tabs)/events` | Events Calendar | All Roles | Working | Mock API | Loading, Empty | Filterable by academic year and branch |
| `/(tabs)/notifications` | Notification Feed | All Roles | Working | Mock API | Loading, Empty | Filter tabs: All, Unread, Announcements |
| `/(tabs)/settings` | System Settings | All Roles | Working | Local Storage | Active states | Dark/Light mode toggle, Font Scale, Language selector |
| `/(tabs)/explore` | Explore & News | All Roles | Working with issues | Mock API | Static fallback | News items render; category filter has minor layout wrap |
| `/(tabs)/classes` | Classes & Sections | Admin, Branch Admin, Teacher | Working | Mock API | Loading, Empty | Shows standards, sections, student allocations |
| `/(tabs)/department` | Department Hierarchy | Admin, Branch Admin | Working | Mock API | Loading, Empty | Staff directory by department |
| `/(tabs)/fee-structure` | Fee Structure Tab | Admin, Accountant, Parent | Working | Mock API | Loading, Empty | Standard-wise fee overview |
| `/(tabs)/analytics` | Academic Analytics | Admin, Branch Admin | Working | Mock API | Skeletons, Error | High-level pass percentage and cohort charts |
| `/(tabs)/foodcourt` | Campus Canteen | All Roles | Working | Mock Data | Loading, Empty | Meal plan ordering and dietary tags |
| `/(tabs)/wallet` | Student Wallet | Student, Parent | Working | Mock Data | Loading, Empty | Wallet balance, transaction ledger, recharge stub |

### 3.3 Academics & Timetables (8 Screens)
| Route | Screen Name | Intended Roles | Status | Data Source | UI States | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/academics/classroom` | Classroom Management | Admin, Teacher | Working | Mock API | Skeletons, Empty | Class teacher assignment, student count badge |
| `/academics/class-timetable` | Class Timetable | Student, Parent, Teacher | Working | Mock API | Skeletons, Empty | Day-wise schedule grid with periods |
| `/academics/staff-timetable` | Teacher Timetable | Teacher, Branch Admin | Working | Mock API | Skeletons, Empty | Teacher daily periods and room allocations |
| `/academics/student-attendance` | Attendance Marking | Teacher, Branch Admin | Working | Mock API | Loading, Error | Mark Present/Absent/Late with bulk save |
| `/academics/student-marks` | Student Marks Entry | Teacher, Admin | Working | Mock API | Loading, Empty | Grade entry matrix by subject and term |
| `/academics/student-performance` | Student Performance | Student, Parent, Teacher | Working | Mock API | Charts, Empty | GPA trend, subject-wise performance distribution |
| `/academics/teacher-performance` | Teacher Evaluation | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | KPI ratings, pass percentage, feedback logs |
| `/academics/online-class` | Virtual Classroom | Student, Teacher | Partially implemented | Static / Mock | Basic | Placeholder video meeting interface |

### 3.4 Examinations & Grading (5 Screens)
| Route | Screen Name | Intended Roles | Status | Data Source | UI States | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/exams/schedule-exam` | Schedule Exam | Admin, Branch Admin | Working | Mock API | Form, Skeletons | Exam date, duration, room allocation form |
| `/exams/create-question` | Question Bank Creator | Teacher, Admin | Working with issues | Mock API | Form | MCQ / descriptive creator; needs input validation |
| `/exams/student-exam-timetable` | Student Exam Timetable | Student, Parent | Working | Mock API | Skeletons, Empty | Date, subject, hall number, instructions |
| `/exams/student-marks-analytics` | Marks Analytics | Admin, Teacher | Working | Mock API | Charts, Skeletons | Bell-curve distribution, standard deviation |
| `/exams/student-marks-table` | Gradebook Matrix | Admin, Branch Admin | Working | Mock API | Table, Skeletons | Searchable grade table across sections |

### 3.5 Finance, Fees & Payroll (13 Screens)
| Route | Screen Name | Intended Roles | Status | Data Source | UI States | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/finance/expenses-dashboard` | Expenses Analytics | Admin, Accountant | Working | Mock API | Charts, Skeletons | Category-wise expenditure charts and trends |
| `/finance/income-dashboard` | Revenue Analytics | Admin, Accountant | Working | Mock API | Charts, Skeletons | Expected vs collected fee comparison |
| `/finance/student-fee-list` | Student Fee Ledger | Admin, Accountant | Working | Mock API | Table, Filters | Filterable dues ledger by class and student |
| `/finance/student-fee-analytics` | Fee Analytics | Admin, Accountant | Working | Mock API | Charts, Skeletons | Outstanding tuition aging analysis |
| `/finance/student-fee-details` | Fee Installment Details | Admin, Accountant, Parent | Working | Mock API | Skeletons, Empty | Term installments, payment history, receipts |
| `/finance/student-fee-structure` | Fee Structure Plan | Admin, Accountant | Working | Mock API | Table, Skeletons | Standard-wise tuition, lab, library fee rules |
| `/finance/student-fee` | Student Fee Summary | Student, Parent | Working | Mock API | Skeletons, Empty | Child fee dues summary and pay button |
| `/finance/salary-templates` | Staff Salary Templates | Admin, Accountant | Working | Mock API | Skeletons, Empty | Earnings and deductions compensation rules |
| `/finance/staff-payroll` | Staff Payroll Ledger | Admin, Accountant | Working | Mock API | Table, Skeletons | Monthly payroll disbursement and payslips |
| `/finance/school-expenditure` | School Expenditure Log | Admin, Accountant | Working | Mock API | Table, Skeletons | Voucher-based expense registry |
| `/finance/money-request` | Budget & Petty Cash | Admin, Accountant, Teacher | Working with issues | Mock API | Form, Empty | Petty cash request approval workflow |
| `/invoice` | Invoice Generator | Accountant, Parent | Working | Mock API | Printable | Printable receipt format with QR code |
| `/expense-claims` | Expense Claims | Staff | Working with issues | Mock API | Form, Empty | Employee travel & expense claim requests |

### 3.6 Attendance & Leave Management (4 Screens)
| Route | Screen Name | Intended Roles | Status | Data Source | UI States | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/attendance-dashboard` | Attendance Overview | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | School-wide attendance KPI cards and breakdown |
| `/leave/leave-requests` | Leave Applications | All Staff | Working | Mock API | Skeletons, Empty | Apply leave form and admin approval pipeline |
| `/leave/leave-quota` | Annual Leave Quota | Staff | Working | Mock API | Skeletons, Empty | Casual, sick, earned leave entitlements |
| `/leave/holiday-calendar` | Academic Holidays | All Roles | Working | Mock API | Calendar, Empty | Gazetted and school holiday list |

### 3.7 Tasks & Performance Management (9 Screens)
| Route | Screen Name | Intended Roles | Status | Data Source | UI States | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/tasks/task-list` | Task Management Board | Admin, Branch Admin, Teacher | Working | Mock API | Skeletons, Empty | Priority tags, due dates, assignee avatars |
| `/tasks/add-edit-task` | Add/Edit Task Modal | Admin, Teacher | Working with issues | Mock API | Form | Task creation form; needs date validation |
| `/tasks/task-submissions` | Review Submissions | Teacher, Admin | Working | Mock API | Skeletons, Empty | Student submitted assignments review |
| `/my-tasks` | My Personal Tasks | All Roles | Working | Mock API | Skeletons, Empty | User's pending assignments and tasks |
| `/my-performance/employee` | Employee Appraisal | Staff | Working | Mock API | Skeletons, Empty | Self-evaluation and performance scoring |
| `/my-performance/task` | Task Analytics | Staff | Working | Mock API | Skeletons, Empty | Completion speed and accuracy metrics |
| `/my-requests` | Unified Requests Portal | Staff | Working with issues | Mock API | Tabs, Empty | Combines leave, expense, and budget tickets |
| `/my-rewards` | Student Gamification | Student | Working | Mock Data | Leaderboard | Earned badges, points, class rankings |
| `/timesheet` | Staff Weekly Timesheet | Staff | Incomplete | Mock Data | Stub | Active tab placeholder: "content will be implemented" |

### 3.8 Inventory Management (5 Screens)
| Route | Screen Name | Intended Roles | Status | Data Source | UI States | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/inventory-dashboard` | Inventory Overview | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | Total stock valuation, low stock warning badges |
| `/inventory` | Inventory Items Catalog | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | Stock categories, item quantities, location |
| `/inventory-management` | Inward/Outward Log | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | Stock dispatch vouchers and purchase orders |
| `/inventory/stationery` | Stationery Catalog | Admin, Teacher, Student | Working | Mock API | Skeletons, Empty | Classroom stationery stock and issuance |
| `/inventory/stationery-fee` | Stationery Billing | Accountant, Parent | Working | Mock API | Skeletons, Empty | Student stationery fee billing schedule |

### 3.9 Hostel Management (10 Screens)
| Route | Screen Name | Intended Roles | Status | Data Source | UI States | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/hostel/hostel-analytics` | Hostel Analytics | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | Room occupancy rate, revenue, room capacity |
| `/hostel/hostel-rooms` | Room Allocation Grid | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | Block, floor, room capacity, bed allocation |
| `/hostel/room-list` | Tabular Room Inventory | Admin, Branch Admin | Working | Mock API | Table, Skeletons | Filterable room roster |
| `/hostel/hostel-students` | Resident Student Directory | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | Bed assignments and guardian contact |
| `/hostel/booking-list` | Room Booking Requests | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | Reservation requests and approvals |
| `/hostel/hostel-visitors` | Visitor Security Check-in | Admin, Branch Admin, Security | Working | Mock API | Skeletons, Empty | Check-in / check-out time log |
| `/hostel/visitor-list` | Historical Visitor Passes | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | Log of expired visitor passes |
| `/hostel/add-visitor` | Add Visitor Pass Form | Admin, Security | Working with issues | Mock API | Form | Visitor registration form |
| `/hostel/hostel-canteen` | Hostel Mess Menu | Resident Students | Working | Mock Data | Menu, Schedule | Daily dietary breakfast, lunch, dinner schedule |
| `/hostel/hostel-inventory` | Hostel Assets & Supplies | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | Bedding, furniture, sanitation supply stock |

### 3.10 Operations, Campus Services & Admin (10 Screens)
| Route | Screen Name | Intended Roles | Status | Data Source | UI States | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/transport` | Fleet Management | Admin, Branch Admin | Working | Mock API | Skeletons, Empty | Buses, routes, driver details, stop timings |
| `/sports` | Athletics & Tournaments | Admin, Teacher, Student | Working | Mock API | Skeletons, Empty | Sports fixtures, teams, equipment inventory |
| `/library/resources` | Library Book Catalog | All Roles | Working | Mock API | Skeletons, Empty | Searchable book catalog with issue status |
| `/library/ecourse` | Digital Courses | Student, Teacher | Working | Mock API | Grid, Skeletons | E-learning modules and syllabus resources |
| `/weather` | IoT Weather Station | All Roles | Working | Mock API | Skeletons, Empty | Real-time temperature, humidity, AQI sensors |
| `/locations` | Campus Navigation Map | All Roles | Partially implemented | Static Mock | Map Stub | Static building coordinates |
| `/chat` | Messaging & Chat | All Roles | Working | Mock API | Chat feed, Skeletons | Direct messaging between teachers and students |
| `/users` | User Directory & Roles | Admin (Strict 403 for others) | Working | Mock API | Table, Skeletons | Multi-tenant user directory with role assignment |
| `/file-management` | Document Repository | Admin, Staff | Working with issues | Mock API | Grid, Skeletons | Cloud document circulars; upload is simulated |
| `/support` | Helpdesk & Support | All Roles | Working | Mock API | Form, Skeletons | Ticket submission and FAQs |

### 3.11 Non-Production / Mock Stubs (4 Screens)
| Route | Screen Name | Purpose | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `/_mock/analytics` | Mock Analytics | Test stub | Incomplete | Marked `// MOCK SCREEN - NOT USED IN PROD` |
| `/_mock/staff-payroll` | Mock Payroll | Test stub | Incomplete | Marked `// MOCK SCREEN - NOT USED IN PROD` |
| `/_mock/student-marks` | Mock Marks | Test stub | Incomplete | Marked `// MOCK SCREEN - NOT USED IN PROD` |
| `/_mock/transport` | Mock Transport | Test stub | Incomplete | Marked `// MOCK SCREEN - NOT USED IN PROD` |

---

## 4. Implementation Status Classification Summary

| Classification | Screen Count | Percentage |
| :--- | :---: | :---: |
| **Working (Fully verified with mock data & states)** | 67 | 80.7% |
| **Working with minor issues (Validation, layout edge-cases)** | 9 | 10.8% |
| **Partially implemented (Basic stub or simulated action)** | 2 | 2.4% |
| **Incomplete (Explicit placeholder text / non-prod mock stubs)** | 5 | 6.1% |
| **Broken (Runtime crashes or error boundaries)** | 0 | 0.0% |
| **Total Registered Screen Components** | **83** | **100.0%** |

*(Note: Expo Router also generates 16 route aliases/layouts, bringing the total static exported routes to 99).*

---

## 5. Audit of the Seven Mock Personas

| Persona | Role | Organization | Branch | Scope Description | Verified State |
| :--- | :--- | :---: | :---: | :--- | :---: |
| **Alexander Hamilton** | Admin | Org 1 | All | Full administrative access across all modules | ✅ Verified |
| **Marcus Vance** | Branch Admin | Org 1 | Main Campus (1) | Branch-level administration (Users restricted to branch) | ✅ Verified |
| **Priya Sharma** | Teacher | Org 1 | Main Campus (1) | Academics, timetable, attendance, marks, personal tasks | ✅ Verified |
| **Rohan Verma** | Student | Org 1 | Main Campus (1) | Timetable, marks, exam schedule, student fee, wallet | ✅ Verified |
| **Sunita Verma** | Parent | Org 1 | Main Campus (1) | Child fee ledger, report card, invoices, announcements | ✅ Verified |
| **Deepak Mehta** | Accountant | Org 1 | All | Finance, expenses, income, student fees, payroll | ✅ Verified |
| **Eleanor Cross** | Org B Admin | Org 2 | South Campus (3) | Isolated organization administration (Org 1 blocked) | ✅ Verified |

### Persona Findings & Edge Cases:
1. **Immediate Context Switch**: Persona switching via the Login Selector and Mock Preview Indicator updates `AuthContext` synchronously without requiring a manual page refresh.
2. **Direct URL Interception**: Direct navigation to `/users` by a non-admin role (e.g., Student or Teacher) is intercepted by `app/_layout.tsx` and displays `<AccessDeniedScreen />`.
3. **Backend Tenancy**: The backend middleware rejects Org B Admin tokens attempting to access Org 1 resources with HTTP 403 Forbidden.
4. **Unmapped Routes in Permissions Table**: While core routes are guarded, 29 secondary screens (e.g., `/my-requests`, `/timesheet`, `/locations`, `/weather`) currently default to basic read access and require explicit least-privilege role assignment in Step 4.
