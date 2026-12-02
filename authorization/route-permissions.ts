/**
 * Route Permissions Registry and Direct URL Access Guard for VisionariesAI
 * Enforces deny-by-default access control for all application routes
 */

import { Permission, UserSessionContext } from './types';

export interface RoutePermissionRule {
  pattern: RegExp;
  requiredPermissions: Permission[];
  roles?: string[];
  requiresSuperuser?: boolean;
  name: string;
}

export const ROUTE_PERMISSION_RULES: RoutePermissionRule[] = [
  // Dashboard, Core Tabs & Top-Level Aliases
  { pattern: /^\/$/, requiredPermissions: ['dashboard.view'], name: 'Dashboard' },
  { pattern: /^\/\(tabs\)\/?$/, requiredPermissions: ['dashboard.view'], name: 'Dashboard' },
  { pattern: /^\/home/, requiredPermissions: ['dashboard.view'], name: 'Home Landing' },
  { pattern: /^\/\(tabs\)\/events/, requiredPermissions: ['events.view'], name: 'Events Calendar' },
  { pattern: /^\/events/, requiredPermissions: ['events.view'], name: 'Events Calendar' },
  { pattern: /^\/\(tabs\)\/notifications/, requiredPermissions: ['notifications.view'], name: 'Notifications Feed' },
  { pattern: /^\/notifications/, requiredPermissions: ['notifications.view'], name: 'Notifications Feed' },
  { pattern: /^\/\(tabs\)\/analytics/, requiredPermissions: ['dashboard.analytics'], name: 'Analytics Dashboard' },
  { pattern: /^\/analytics/, requiredPermissions: ['dashboard.analytics'], name: 'Analytics Dashboard' },
  { pattern: /^\/\(tabs\)\/explore/, requiredPermissions: ['explore.view'], name: 'Explore & News' },
  { pattern: /^\/explore/, requiredPermissions: ['explore.view'], name: 'Explore & News' },
  { pattern: /^\/\(tabs\)\/settings/, requiredPermissions: ['settings.view'], name: 'Settings' },
  { pattern: /^\/settings/, requiredPermissions: ['settings.view'], name: 'Settings' },
  { pattern: /^\/\(tabs\)\/fee-structure/, requiredPermissions: ['finance.fees.structure'], name: 'Fee Structure' },
  { pattern: /^\/fee-structure/, requiredPermissions: ['finance.fees.structure'], name: 'Fee Structure' },

  // Academics & Library
  { pattern: /^\/classes/, requiredPermissions: ['academics.classes.view'], name: 'Classes & Sections' },
  { pattern: /^\/\(tabs\)\/classes/, requiredPermissions: ['academics.classes.view'], name: 'Classes & Sections' },
  { pattern: /^\/department/, requiredPermissions: ['academics.department.view'], name: 'Departments' },
  { pattern: /^\/\(tabs\)\/department/, requiredPermissions: ['academics.department.view'], name: 'Departments' },
  { pattern: /^\/academics\/staff-timetable/, requiredPermissions: ['academics.timetable.staff'], name: 'Staff Timetable' },
  { pattern: /^\/academics\/class-timetable/, requiredPermissions: ['academics.timetable.class'], name: 'Class Timetable' },
  { pattern: /^\/academics\/student-attendance/, requiredPermissions: ['academics.attendance.mark'], name: 'Student Attendance' },
  { pattern: /^\/academics\/classroom/, requiredPermissions: ['academics.classroom.view'], name: 'Classroom' },
  { pattern: /^\/academics\/online-class/, requiredPermissions: ['academics.online.view'], name: 'Online Classes' },
  { pattern: /^\/academics\/student-marks/, requiredPermissions: ['academics.marks.entry'], name: 'Marks Entry' },
  { pattern: /^\/academics\/student-performance/, requiredPermissions: ['academics.performance.student'], name: 'Student Performance' },
  { pattern: /^\/academics\/teacher-performance/, requiredPermissions: ['academics.performance.teacher'], name: 'Teacher Performance' },
  { pattern: /^\/library\/ecourse/, requiredPermissions: ['academics.view'], name: 'E-Learning Courses' },
  { pattern: /^\/library\/resources/, requiredPermissions: ['academics.view'], name: 'Library Resources' },

  // Examinations
  { pattern: /^\/exams\/student-exam-timetable/, requiredPermissions: ['exams.timetable'], name: 'Exam Timetable' },
  { pattern: /^\/exams\/schedule-exam/, requiredPermissions: ['exams.schedule'], name: 'Schedule Exam' },
  { pattern: /^\/exams\/create-question/, requiredPermissions: ['exams.questions'], name: 'Question Bank' },
  { pattern: /^\/exams\/student-marks-table/, requiredPermissions: ['exams.marks.table'], name: 'Student Marks Table' },
  { pattern: /^\/exams\/student-marks-analytics/, requiredPermissions: ['exams.marks.analytics'], name: 'Marks Analytics' },

  // Finance, Fees & Payroll
  { pattern: /^\/finance\/expenses-dashboard/, requiredPermissions: ['finance.expenses'], name: 'Expenses Dashboard' },
  { pattern: /^\/finance\/income-dashboard/, requiredPermissions: ['finance.income'], name: 'Income Dashboard' },
  { pattern: /^\/finance\/student-fee-analytics/, requiredPermissions: ['finance.fees.analytics'], name: 'Fee Analytics' },
  { pattern: /^\/finance\/student-fee-list/, requiredPermissions: ['finance.fees.list'], name: 'Student Fee Ledger' },
  { pattern: /^\/finance\/student-fee-details/, requiredPermissions: ['finance.fees.details'], name: 'Fee Details & Dues' },
  { pattern: /^\/finance\/student-fee-structure/, requiredPermissions: ['finance.fees.structure'], name: 'Fee Structure Plan' },
  { pattern: /^\/finance\/student-fee($|\/)/, requiredPermissions: ['finance.fees.details'], name: 'Student Fee Summary' },
  { pattern: /^\/finance\/salary-templates/, requiredPermissions: ['finance.salary'], name: 'Salary Templates' },
  { pattern: /^\/finance\/school-expenditure/, requiredPermissions: ['finance.expenditure'], name: 'School Expenditure' },
  { pattern: /^\/finance\/staff-payroll/, requiredPermissions: ['finance.payroll'], name: 'Staff Payroll' },
  { pattern: /^\/finance\/money-request/, requiredPermissions: ['finance.expenses'], name: 'Money & Budget Request' },
  { pattern: /^\/expense-claims/, requiredPermissions: ['personal.expense_claims'], name: 'Expense Claims' },
  { pattern: /^\/invoice/, requiredPermissions: ['finance.fees.details'], name: 'Fee Invoice' },
  { pattern: /^\/wallet/, requiredPermissions: ['finance.wallet'], name: 'Student Wallet' },
  { pattern: /^\/\(tabs\)\/wallet/, requiredPermissions: ['finance.wallet'], name: 'Student Wallet' },

  // Tasks & Workflow
  { pattern: /^\/tasks\/task-list/, requiredPermissions: ['tasks.view'], name: 'Task Board' },
  { pattern: /^\/tasks\/add-edit-task/, requiredPermissions: ['tasks.manage'], name: 'Add / Edit Task' },
  { pattern: /^\/tasks\/task-submissions/, requiredPermissions: ['tasks.review'], name: 'Task Submissions' },
  { pattern: /^\/my-tasks/, requiredPermissions: ['tasks.own'], name: 'My Tasks' },
  { pattern: /^\/my-requests/, requiredPermissions: ['personal.requests'], name: 'My Requests' },
  { pattern: /^\/my-performance\/task/, requiredPermissions: ['personal.performance.task'], name: 'Task Performance' },
  { pattern: /^\/my-performance\/employee/, requiredPermissions: ['personal.performance.employee'], name: 'Employee Performance' },

  // Leave Management
  { pattern: /^\/leave\/leave-requests/, requiredPermissions: ['leave.apply'], name: 'Leave Requests' },
  { pattern: /^\/leave\/leave-quota/, requiredPermissions: ['leave.quota'], name: 'Leave Quota' },
  { pattern: /^\/leave\/holiday-calendar/, requiredPermissions: ['leave.calendar'], name: 'Holiday Calendar' },

  // Operations & Assets
  { pattern: /^\/attendance-dashboard/, requiredPermissions: ['operations.attendance.dashboard'], name: 'Attendance Dashboard' },
  { pattern: /^\/transport/, requiredPermissions: ['operations.transport'], name: 'Transport Fleet' },
  { pattern: /^\/locations/, requiredPermissions: ['operations.locations'], name: 'Branch Locations' },
  { pattern: /^\/users/, requiredPermissions: ['operations.users.manage'], name: 'Users Management' },
  { pattern: /^\/inventory-dashboard/, requiredPermissions: ['inventory.view'], name: 'Inventory Dashboard' },
  { pattern: /^\/inventory\/stationery/, requiredPermissions: ['inventory.stationery'], name: 'Stationery Items' },
  { pattern: /^\/inventory\/stationery-fee/, requiredPermissions: ['inventory.stationery_fee'], name: 'Stationery Fees' },
  { pattern: /^\/inventory-management/, requiredPermissions: ['inventory.manage'], name: 'Inventory Management' },
  { pattern: /^\/inventory/, requiredPermissions: ['inventory.manage'], name: 'Inventory Catalog' },
  { pattern: /^\/file-management/, requiredPermissions: ['personal.file_management'], name: 'File Management' },
  { pattern: /^\/weather/, requiredPermissions: ['personal.weather'], name: 'IoT Weather Station' },

  // Hostel
  { pattern: /^\/hostel\/hostel-rooms/, requiredPermissions: ['hostel.rooms'], name: 'Hostel Rooms' },
  { pattern: /^\/hostel\/room-list/, requiredPermissions: ['hostel.rooms'], name: 'Hostel Room List' },
  { pattern: /^\/hostel\/booking-list/, requiredPermissions: ['hostel.rooms'], name: 'Hostel Booking List' },
  { pattern: /^\/hostel\/hostel-students/, requiredPermissions: ['hostel.students'], name: 'Hostel Students' },
  { pattern: /^\/hostel\/hostel-visitors/, requiredPermissions: ['hostel.visitors'], name: 'Hostel Visitors' },
  { pattern: /^\/hostel\/visitor-list/, requiredPermissions: ['hostel.visitors'], name: 'Hostel Visitor List' },
  { pattern: /^\/hostel\/add-visitor/, requiredPermissions: ['hostel.visitors'], name: 'Add Visitor Pass' },
  { pattern: /^\/hostel\/hostel-canteen/, requiredPermissions: ['hostel.canteen'], name: 'Hostel Canteen' },
  { pattern: /^\/hostel\/hostel-inventory/, requiredPermissions: ['hostel.inventory'], name: 'Hostel Inventory' },
  { pattern: /^\/hostel\/hostel-analytics/, requiredPermissions: ['hostel.analytics'], name: 'Hostel Analytics' },

  // Personal & Campus Life
  { pattern: /^\/foodcourt/, requiredPermissions: ['personal.foodcourt'], name: 'Food Court' },
  { pattern: /^\/\(tabs\)\/foodcourt/, requiredPermissions: ['personal.foodcourt'], name: 'Food Court' },
  { pattern: /^\/my-rewards/, requiredPermissions: ['personal.rewards'], name: 'My Rewards' },
  { pattern: /^\/timesheet/, requiredPermissions: ['personal.timesheet'], name: 'Timesheet' },
  { pattern: /^\/sports/, requiredPermissions: ['personal.sports'], name: 'Sports' },
  { pattern: /^\/chat/, requiredPermissions: ['personal.chat'], name: 'Chat & Messages' },
  { pattern: /^\/support/, requiredPermissions: ['personal.support'], name: 'Support Helpdesk' },

  // Legacy Mock Stubs (Protected with specific required permissions)
  { pattern: /^\/_mock\/analytics/, requiredPermissions: ['dashboard.analytics'], name: 'Mock Analytics' },
  { pattern: /^\/_mock\/staff-payroll/, requiredPermissions: ['finance.payroll'], name: 'Mock Payroll' },
  { pattern: /^\/_mock\/student-marks/, requiredPermissions: ['academics.marks.entry'], name: 'Mock Marks' },
  { pattern: /^\/_mock\/transport/, requiredPermissions: ['operations.transport'], name: 'Mock Transport' },
];

// Always public routes (do not require permission check)
export const PUBLIC_ROUTES = [
  /^\/splash/,
  /^\/auth\//,
  /^\/onboarding/,
];

export interface AuthorizationCheckResult {
  authorized: boolean;
  ruleName?: string;
  missingPermissions?: Permission[];
  reason?: string;
}

/**
 * Validates whether the given route path is authorized for the current user context
 * Enforces strict deny-by-default for unknown protected routes
 */
export function isRouteAuthorized(
  pathname: string,
  context: UserSessionContext
): AuthorizationCheckResult {
  if (!pathname) {
    return { authorized: true };
  }

  // Normalize path (strip query params, trailing slashes)
  const normalizedPath = pathname.split('?')[0].replace(/\/$/, '') || '/';

  // Public routes always pass
  if (PUBLIC_ROUTES.some((p) => p.test(normalizedPath))) {
    return { authorized: true };
  }

  // Superusers always pass
  if (context.is_superuser) {
    return { authorized: true };
  }

  const userPerms = new Set<string>((context.permissions || []).map((p) => String(p)));
  const userRole = (context.role || '').toLowerCase().trim();

  // Find matching rule
  const matchedRule = ROUTE_PERMISSION_RULES.find((rule) => rule.pattern.test(normalizedPath));

  // Deny-by-default for unknown protected routes
  if (!matchedRule) {
    return {
      authorized: false,
      reason: `Route '${normalizedPath}' is not recognized or permitted.`,
    };
  }

  // Check roles constraint if specified
  if (matchedRule.roles && matchedRule.roles.length > 0) {
    const roleMatches = matchedRule.roles.some((r) => r.toLowerCase().trim() === userRole);
    if (!roleMatches) {
      return {
        authorized: false,
        ruleName: matchedRule.name,
        reason: `Role '${context.role}' is not permitted to access ${matchedRule.name}.`,
      };
    }
  }

  // Check permissions
  const missing = matchedRule.requiredPermissions.filter((p) => !userPerms.has(p));
  if (missing.length > 0) {
    return {
      authorized: false,
      ruleName: matchedRule.name,
      missingPermissions: missing,
      reason: `Missing required permission(s): ${missing.join(', ')}`,
    };
  }

  return { authorized: true, ruleName: matchedRule.name };
}
