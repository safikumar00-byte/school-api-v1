/**
 * Central Role Permissions Mapping for VisionariesAI
 * Explicit, deny-by-default permission sets assigned to each role/persona
 */

import { Permission, RoleType } from './types';

// Admin: Full system superuser access across all modules
export const ADMIN_PERMISSIONS: Permission[] = [
  'dashboard.view',
  'dashboard.analytics',
  'events.view',
  'notifications.view',
  'explore.view',
  'settings.view',

  // Academics
  'academics.view',
  'academics.manage',
  'academics.department.view',
  'academics.classes.view',
  'academics.classroom.view',
  'academics.online.view',
  'academics.timetable.staff',
  'academics.timetable.class',
  'academics.attendance.mark',
  'academics.attendance.staff',
  'academics.marks.entry',
  'academics.performance.student',
  'academics.performance.teacher',

  // Examinations
  'exams.view',
  'exams.manage',
  'exams.schedule',
  'exams.questions',
  'exams.timetable',
  'exams.marks.table',
  'exams.marks.analytics',

  // Finance
  'finance.view',
  'finance.manage',
  'finance.expenses',
  'finance.income',
  'finance.fees.analytics',
  'finance.fees.list',
  'finance.fees.details',
  'finance.fees.structure',
  'finance.salary',
  'finance.expenditure',
  'finance.payroll',
  'finance.wallet',

  // Tasks & Workflow
  'tasks.view',
  'tasks.manage',
  'tasks.submit',
  'tasks.review',
  'tasks.own',

  // Leave Management
  'leave.view',
  'leave.apply',
  'leave.manage',
  'leave.quota',
  'leave.calendar',

  // Operations & Assets
  'operations.attendance.dashboard',
  'operations.transport',
  'operations.locations',
  'operations.users.manage',
  'inventory.view',
  'inventory.manage',
  'inventory.stationery',
  'inventory.stationery_fee',

  // Hostel
  'hostel.view',
  'hostel.manage',
  'hostel.rooms',
  'hostel.students',
  'hostel.visitors',
  'hostel.canteen',
  'hostel.inventory',
  'hostel.analytics',

  // Personal
  'personal.rewards',
  'personal.timesheet',
  'personal.performance.employee',
  'personal.performance.task',
  'personal.foodcourt',
  'personal.sports',
  'personal.chat',
  'personal.support',
  'personal.requests',
  'personal.expense_claims',
  'personal.file_management',
  'personal.weather',
];

// Branch Admin (Marcus Vance): Branch-level administration, academics, attendance, staff/students, local reports
export const BRANCH_ADMIN_PERMISSIONS: Permission[] = [
  'dashboard.view',
  'dashboard.analytics',
  'events.view',
  'notifications.view',
  'explore.view',
  'settings.view',

  // Academics
  'academics.view',
  'academics.manage',
  'academics.department.view',
  'academics.classes.view',
  'academics.classroom.view',
  'academics.timetable.staff',
  'academics.timetable.class',
  'academics.attendance.mark',
  'academics.attendance.staff',
  'academics.performance.student',
  'academics.performance.teacher',

  // Examinations
  'exams.view',
  'exams.manage',
  'exams.schedule',
  'exams.timetable',
  'exams.marks.analytics',

  // Limited Finance (Branch student fee summaries only, NO salary/expenses/payroll)
  'finance.view',
  'finance.fees.analytics',
  'finance.fees.list',

  // Tasks
  'tasks.view',
  'tasks.manage',
  'tasks.review',
  'tasks.own',

  // Leave
  'leave.view',
  'leave.apply',
  'leave.manage',
  'leave.quota',
  'leave.calendar',

  // Operations
  'operations.attendance.dashboard',
  'operations.transport',
  'operations.locations',
  'operations.users.manage',
  'inventory.view',
  'inventory.manage',

  // Personal
  'personal.timesheet',
  'personal.performance.employee',
  'personal.foodcourt',
  'personal.sports',
  'personal.chat',
  'personal.support',
];

// Teacher (Priya Sharma): Teaching, timetable, attendance marking, student marks, homework, tasks, own leave
export const TEACHER_PERMISSIONS: Permission[] = [
  'dashboard.view',
  'events.view',
  'notifications.view',
  'explore.view',
  'settings.view',

  // Academics
  'academics.view',
  'academics.classes.view',
  'academics.classroom.view',
  'academics.online.view',
  'academics.timetable.staff',
  'academics.timetable.class',
  'academics.attendance.mark',
  'academics.marks.entry',
  'academics.performance.student',

  // Examinations
  'exams.view',
  'exams.schedule',
  'exams.questions',
  'exams.timetable',
  'exams.marks.table',
  'exams.marks.analytics',

  // Tasks
  'tasks.view',
  'tasks.manage',
  'tasks.review',
  'tasks.own',

  // Leave
  'leave.view',
  'leave.apply',
  'leave.quota',
  'leave.calendar',

  // Personal
  'personal.rewards',
  'personal.timesheet',
  'personal.performance.employee',
  'personal.foodcourt',
  'personal.sports',
  'personal.chat',
  'personal.support',
];

// Student (Rohan Verma): Student dashboard, timetable, classroom, marks, own exams, wallet, rewards, foodcourt
export const STUDENT_PERMISSIONS: Permission[] = [
  'dashboard.view',
  'events.view',
  'notifications.view',
  'explore.view',
  'settings.view',

  // Academics (Student view)
  'academics.view',
  'academics.classroom.view',
  'academics.online.view',
  'academics.timetable.class',
  'academics.performance.student',

  // Examinations
  'exams.view',
  'exams.timetable',

  // Student Finance
  'finance.wallet',
  'finance.fees.details',

  // Tasks & Workflow (Personal)
  'tasks.own',
  'tasks.submit',

  // Leave
  'leave.calendar',

  // Campus Life
  'personal.rewards',
  'personal.foodcourt',
  'personal.sports',
  'personal.chat',
  'personal.support',
];

// Parent (Sunita Verma): Ward fees, ward attendance, academic progress, exam timetable, communication, calendar
export const PARENT_PERMISSIONS: Permission[] = [
  'dashboard.view',
  'events.view',
  'notifications.view',
  'explore.view',
  'settings.view',

  // Academics (Ward monitoring)
  'academics.view',
  'academics.timetable.class',
  'academics.performance.student',

  // Examinations
  'exams.view',
  'exams.timetable',

  // Fees & Payment
  'finance.view',
  'finance.fees.list',
  'finance.fees.details',
  'finance.wallet',

  // Leave & Transport
  'leave.calendar',
  'operations.transport',

  // Campus Life
  'personal.foodcourt',
  'personal.sports',
  'personal.chat',
  'personal.support',
];

// Accountant (Deepak Mehta): Comprehensive finance management, fees, payroll, salary, inventory audit
export const ACCOUNTANT_PERMISSIONS: Permission[] = [
  'dashboard.view',
  'dashboard.analytics',
  'events.view',
  'notifications.view',
  'explore.view',
  'settings.view',

  // Finance & Fees
  'finance.view',
  'finance.manage',
  'finance.expenses',
  'finance.income',
  'finance.fees.analytics',
  'finance.fees.list',
  'finance.fees.details',
  'finance.fees.structure',
  'finance.salary',
  'finance.expenditure',
  'finance.payroll',
  'finance.wallet',

  // Operations (Audit & Valuation)
  'operations.attendance.dashboard',
  'inventory.view',
  'inventory.stationery_fee',

  // Leave
  'leave.view',
  'leave.apply',
  'leave.quota',
  'leave.calendar',

  // Personal
  'personal.timesheet',
  'personal.foodcourt',
  'personal.sports',
  'personal.chat',
  'personal.support',
];

// Org B Admin (Eleanor Cross): Full admin permissions strictly within Organization 2
export const ORG_B_ADMIN_PERMISSIONS: Permission[] = [...ADMIN_PERMISSIONS];

/**
 * Get permissions list for a given role or persona ID
 */
export function getPermissionsForRole(roleOrPersonaId: string): Permission[] {
  const normalized = roleOrPersonaId.toLowerCase().trim();

  switch (normalized) {
    case 'admin':
    case 'super administrator':
    case 'superuser':
      return ADMIN_PERMISSIONS;

    case 'branch_admin':
    case 'branch admin':
      return BRANCH_ADMIN_PERMISSIONS;

    case 'teacher':
      return TEACHER_PERMISSIONS;

    case 'student':
      return STUDENT_PERMISSIONS;

    case 'parent':
      return PARENT_PERMISSIONS;

    case 'accountant':
      return ACCOUNTANT_PERMISSIONS;

    case 'org_b_admin':
    case 'org b admin':
      return ORG_B_ADMIN_PERMISSIONS;

    default:
      return ['dashboard.view', 'events.view', 'notifications.view', 'settings.view'];
  }
}
