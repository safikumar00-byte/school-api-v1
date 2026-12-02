/**
 * Focused Unit Tests: Route Permissions & Authorization Subsystem
 */

import { isRouteAuthorized, ROUTE_PERMISSION_RULES, PUBLIC_ROUTES } from '../authorization/route-permissions';
import { getPermissionsForRole } from '../authorization/role-permissions';
import { UserSessionContext } from '../authorization/types';

describe('Authorization Subsystem - Route Access Guard', () => {
  const adminContext: UserSessionContext = {
    id: 1,
    email: 'admin@visionariesai.com',
    username: 'admin',
    role: 'Admin',
    is_superuser: true,
    is_staff: true,
    organizationId: 1,
    branchId: 1,
    permissions: getPermissionsForRole('Admin'),
  };

  const studentContext: UserSessionContext = {
    id: 4,
    email: 'rohan.v@visionariesai.com',
    username: 'rohan.student',
    role: 'Student',
    is_superuser: false,
    is_staff: false,
    organizationId: 1,
    branchId: 1,
    permissions: getPermissionsForRole('Student'),
  };

  const accountantContext: UserSessionContext = {
    id: 6,
    email: 'deepak.m@visionariesai.com',
    username: 'deepak.acc',
    role: 'Accountant',
    is_superuser: false,
    is_staff: true,
    organizationId: 1,
    branchId: 1,
    permissions: getPermissionsForRole('Accountant'),
  };

  const branchAdminContext: UserSessionContext = {
    id: 2,
    email: 'marcus.v@visionariesai.com',
    username: 'marcus.admin',
    role: 'Branch Admin',
    is_superuser: false,
    is_staff: true,
    organizationId: 1,
    branchId: 1,
    permissions: getPermissionsForRole('Branch Admin'),
  };

  const teacherContext: UserSessionContext = {
    id: 3,
    email: 'priya.s@visionariesai.com',
    username: 'priya.teacher',
    role: 'Teacher',
    is_superuser: false,
    is_staff: true,
    organizationId: 1,
    branchId: 1,
    permissions: getPermissionsForRole('Teacher'),
  };

  const parentContext: UserSessionContext = {
    id: 5,
    email: 'sunita.v@visionariesai.com',
    username: 'sunita.parent',
    role: 'Parent',
    is_superuser: false,
    is_staff: false,
    organizationId: 1,
    branchId: 1,
    permissions: getPermissionsForRole('Parent'),
  };

  const orgBAdminContext: UserSessionContext = {
    id: 7,
    email: 'eleanor.c@visionariesai.com',
    username: 'eleanor.orgb',
    role: 'Org B Admin',
    is_superuser: false,
    is_staff: true,
    organizationId: 2,
    branchId: 3,
    permissions: getPermissionsForRole('Org B Admin'),
  };

  test('Public routes allow access unconditionally without permissions', () => {
    expect(isRouteAuthorized('/splash', studentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/auth/login', studentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/auth/organisation-email', studentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/onboarding', studentContext).authorized).toBe(true);
  });

  test('Superuser is granted access to all routes', () => {
    expect(isRouteAuthorized('/users', adminContext).authorized).toBe(true);
    expect(isRouteAuthorized('/finance/expenses-dashboard', adminContext).authorized).toBe(true);
    expect(isRouteAuthorized('/academics/classroom', adminContext).authorized).toBe(true);
    expect(isRouteAuthorized('/random-unmapped-route', adminContext).authorized).toBe(true);
  });

  test('Student is granted access to authorized student routes', () => {
    expect(isRouteAuthorized('/academics/class-timetable', studentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/exams/student-exam-timetable', studentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/wallet', studentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/my-tasks', studentContext).authorized).toBe(true);
  });

  test('Student is strictly denied access to administrative and finance routes', () => {
    const usersCheck = isRouteAuthorized('/users', studentContext);
    expect(usersCheck.authorized).toBe(false);
    expect(usersCheck.missingPermissions).toContain('operations.users.manage');

    const expensesCheck = isRouteAuthorized('/finance/expenses-dashboard', studentContext);
    expect(expensesCheck.authorized).toBe(false);
    expect(expensesCheck.missingPermissions).toContain('finance.expenses');

    const payrollCheck = isRouteAuthorized('/finance/staff-payroll', studentContext);
    expect(payrollCheck.authorized).toBe(false);
  });

  test('Accountant has financial routes but is denied academic management', () => {
    expect(isRouteAuthorized('/finance/expenses-dashboard', accountantContext).authorized).toBe(true);
    expect(isRouteAuthorized('/finance/income-dashboard', accountantContext).authorized).toBe(true);
    expect(isRouteAuthorized('/finance/staff-payroll', accountantContext).authorized).toBe(true);

    const classroomCheck = isRouteAuthorized('/academics/classroom', accountantContext);
    expect(classroomCheck.authorized).toBe(false);
    expect(classroomCheck.missingPermissions).toContain('academics.classroom.view');
  });

  test('Deny-by-default: Unknown or unrecognized routes are strictly denied for non-superusers', () => {
    const unknownCheck = isRouteAuthorized('/secret-admin-panel-unknown', studentContext);
    expect(unknownCheck.authorized).toBe(false);
    expect(unknownCheck.reason).toContain('not recognized or permitted');
  });

  test('Dynamic and subpath routes match correctly', () => {
    expect(isRouteAuthorized('/finance/student-fee/123', studentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/academics/classroom?tab=sections', adminContext).authorized).toBe(true);
  });

  test('All 29 previously unclassified routes are explicitly classified with permission rules', () => {
    const unclassified29 = [
      '/my-requests',
      '/timesheet',
      '/locations',
      '/weather',
      '/library/resources',
      '/library/ecourse',
      '/sports',
      '/file-management',
      '/invoice',
      '/expense-claims',
      '/finance/money-request',
      '/finance/school-expenditure',
      '/finance/student-fee',
      '/finance/student-fee-details',
      '/inventory/stationery',
      '/inventory/stationery-fee',
      '/inventory-management',
      '/hostel/room-list',
      '/hostel/booking-list',
      '/hostel/visitor-list',
      '/hostel/add-visitor',
      '/hostel/hostel-canteen',
      '/hostel/hostel-inventory',
      '/home',
      '/_mock/analytics',
      '/_mock/staff-payroll',
      '/_mock/student-marks',
      '/_mock/transport',
      '/auth/redirector',
    ];

    for (const route of unclassified29) {
      const isPublic = PUBLIC_ROUTES.some((p) => p.test(route));
      const matchedRule = ROUTE_PERMISSION_RULES.find((r) => r.pattern.test(route));
      const isClassified = isPublic || Boolean(matchedRule);
      expect(isClassified).toBe(true);
    }
  });

  test('All 7 mock personas are tested against authorized and unauthorized routes', () => {
    // 1. Admin (Superuser)
    expect(isRouteAuthorized('/users', adminContext).authorized).toBe(true);
    expect(isRouteAuthorized('/finance/expenses-dashboard', adminContext).authorized).toBe(true);

    // 2. Branch Admin
    expect(isRouteAuthorized('/classes', branchAdminContext).authorized).toBe(true);
    expect(isRouteAuthorized('/academics/student-attendance', branchAdminContext).authorized).toBe(true);
    expect(isRouteAuthorized('/finance/expenses-dashboard', branchAdminContext).authorized).toBe(false);

    // 3. Teacher
    expect(isRouteAuthorized('/academics/staff-timetable', teacherContext).authorized).toBe(true);
    expect(isRouteAuthorized('/academics/student-attendance', teacherContext).authorized).toBe(true);
    expect(isRouteAuthorized('/exams/create-question', teacherContext).authorized).toBe(true);
    expect(isRouteAuthorized('/users', teacherContext).authorized).toBe(false);
    expect(isRouteAuthorized('/finance/expenses-dashboard', teacherContext).authorized).toBe(false);

    // 4. Student
    expect(isRouteAuthorized('/academics/class-timetable', studentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/exams/student-exam-timetable', studentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/wallet', studentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/academics/student-attendance', studentContext).authorized).toBe(false);
    expect(isRouteAuthorized('/users', studentContext).authorized).toBe(false);

    // 5. Parent
    expect(isRouteAuthorized('/finance/student-fee-list', parentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/finance/student-fee-details', parentContext).authorized).toBe(true);
    expect(isRouteAuthorized('/academics/student-attendance', parentContext).authorized).toBe(false);
    expect(isRouteAuthorized('/users', parentContext).authorized).toBe(false);

    // 6. Accountant
    expect(isRouteAuthorized('/finance/expenses-dashboard', accountantContext).authorized).toBe(true);
    expect(isRouteAuthorized('/finance/income-dashboard', accountantContext).authorized).toBe(true);
    expect(isRouteAuthorized('/finance/staff-payroll', accountantContext).authorized).toBe(true);
    expect(isRouteAuthorized('/academics/classroom', accountantContext).authorized).toBe(false);
    expect(isRouteAuthorized('/hostel/hostel-rooms', accountantContext).authorized).toBe(false);

    // 7. Org B Admin (Has Admin permissions scoped to Organization 2; denied for unknown routes)
    expect(isRouteAuthorized('/classes', orgBAdminContext).authorized).toBe(true);
    expect(isRouteAuthorized('/department', orgBAdminContext).authorized).toBe(true);
    expect(isRouteAuthorized('/finance/expenses-dashboard', orgBAdminContext).authorized).toBe(true);
    expect(isRouteAuthorized('/unknown-route-system', orgBAdminContext).authorized).toBe(false);
  });
});
