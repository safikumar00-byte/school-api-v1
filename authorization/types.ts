/**
 * Central Authorization Types for VisionariesAI School Management System
 */

export type RoleType =
  | 'Admin'
  | 'Branch Admin'
  | 'Teacher'
  | 'Student'
  | 'Parent'
  | 'Accountant'
  | 'Org B Admin'
  | 'Staff'
  | 'Superuser';

export type Permission =
  // Dashboard & Core
  | 'dashboard.view'
  | 'dashboard.analytics'
  | 'events.view'
  | 'notifications.view'
  | 'explore.view'
  | 'settings.view'
  
  // Academics
  | 'academics.view'
  | 'academics.manage'
  | 'academics.department.view'
  | 'academics.classes.view'
  | 'academics.classroom.view'
  | 'academics.online.view'
  | 'academics.timetable.staff'
  | 'academics.timetable.class'
  | 'academics.attendance.mark'
  | 'academics.attendance.staff'
  | 'academics.marks.entry'
  | 'academics.performance.student'
  | 'academics.performance.teacher'
  
  // Examinations
  | 'exams.view'
  | 'exams.manage'
  | 'exams.schedule'
  | 'exams.questions'
  | 'exams.timetable'
  | 'exams.marks.table'
  | 'exams.marks.analytics'
  
  // Finance & Payroll
  | 'finance.view'
  | 'finance.manage'
  | 'finance.expenses'
  | 'finance.income'
  | 'finance.fees.analytics'
  | 'finance.fees.list'
  | 'finance.fees.details'
  | 'finance.fees.structure'
  | 'finance.salary'
  | 'finance.expenditure'
  | 'finance.payroll'
  | 'finance.wallet'
  
  // Tasks & Workflow
  | 'tasks.view'
  | 'tasks.manage'
  | 'tasks.submit'
  | 'tasks.review'
  | 'tasks.own'
  
  // Leave Management
  | 'leave.view'
  | 'leave.apply'
  | 'leave.manage'
  | 'leave.quota'
  | 'leave.calendar'
  
  // Operations & Assets
  | 'operations.attendance.dashboard'
  | 'operations.transport'
  | 'operations.locations'
  | 'operations.users.manage'
  | 'inventory.view'
  | 'inventory.manage'
  | 'inventory.stationery'
  | 'inventory.stationery_fee'
  
  // Hostel
  | 'hostel.view'
  | 'hostel.manage'
  | 'hostel.rooms'
  | 'hostel.students'
  | 'hostel.visitors'
  | 'hostel.canteen'
  | 'hostel.inventory'
  | 'hostel.analytics'
  
  // Personal & Campus Life
  | 'personal.rewards'
  | 'personal.timesheet'
  | 'personal.performance.employee'
  | 'personal.performance.task'
  | 'personal.foodcourt'
  | 'personal.sports'
  | 'personal.chat'
  | 'personal.support'
  | 'personal.requests'
  | 'personal.expense_claims'
  | 'personal.file_management'
  | 'personal.weather';

export interface UserSessionContext {
  id: string | number;
  email: string;
  username: string;
  role: RoleType | string;
  is_superuser: boolean;
  is_staff: boolean;
  organizationId?: number;
  organizationDomain?: string;
  branchId?: number;
  branchIds?: number[];
  canViewAllBranches?: boolean;
  permissions: Permission[] | string[];
}

export interface NavigationChildItem {
  id: string;
  title: string;
  icon?: string;
  route: string;
  requiredPermissions?: Permission[];
  roles?: string[];
  organizationScope?: number[];
  branchScope?: number[];
  status?: 'working' | 'mock' | 'upcoming';
}

export interface NavigationItem {
  id: string;
  title: string;
  icon?: string;
  route?: string;
  requiredPermissions?: Permission[];
  roles?: string[];
  organizationScope?: number[];
  branchScope?: number[];
  status?: 'working' | 'mock' | 'upcoming';
  children?: NavigationChildItem[];
  requiresChildren?: boolean;
}

export interface NavigationSection {
  id: string;
  title: string;
  icon?: string;
  items: NavigationItem[];
  status?: 'working' | 'mock' | 'upcoming';
  requiredPermissions?: Permission[];
  roles?: string[];
  organizationScope?: number[];
}
