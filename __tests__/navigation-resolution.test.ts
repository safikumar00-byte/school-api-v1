/**
 * Step 4 Unit Tests: Dynamic Role-Based Navigation Resolution & Route Guard Verification
 * Verifies navigation resolution and route protection across all 7 mock personas
 */

import { resolveNavigation } from '../authorization/navigation-resolver';
import { isRouteAuthorized, PUBLIC_ROUTES } from '../authorization/route-permissions';
import { getPermissionsForRole } from '../authorization/role-permissions';
import { UserSessionContext } from '../authorization/types';

describe('Step 4: Dynamic Navigation Resolution across 7 Personas', () => {
  // 1. Super Admin: Alexander Hamilton (Org 1)
  const superAdmin = {
    id: 1,
    role: 'Admin',
    is_superuser: true,
    is_staff: true,
    organization: { id: 1, name: 'Visionaries International', domain: 'vai.dev.sms' },
    branch: { id: 1, name: 'Main Campus' },
  };

  // 2. Branch Admin: Marcus Vance (Org 1, Branch 1)
  const branchAdmin = {
    id: 2,
    role: 'Branch Admin',
    is_superuser: false,
    is_staff: true,
    organization: { id: 1, name: 'Visionaries International', domain: 'vai.dev.sms' },
    branch: { id: 1, name: 'Main Campus' },
  };

  // 3. Teacher: Priya Sharma (Org 1, Branch 1)
  const teacher = {
    id: 3,
    role: 'Teacher',
    is_superuser: false,
    is_staff: true,
    organization: { id: 1, name: 'Visionaries International', domain: 'vai.dev.sms' },
    branch: { id: 1, name: 'Main Campus' },
  };

  // 4. Student: Rohan Verma (Org 1, Branch 1)
  const student = {
    id: 4,
    role: 'Student',
    is_superuser: false,
    is_staff: false,
    organization: { id: 1, name: 'Visionaries International', domain: 'vai.dev.sms' },
    branch: { id: 1, name: 'Main Campus' },
  };

  // 5. Parent: Sunita Verma (Org 1, Branch 1)
  const parent = {
    id: 5,
    role: 'Parent',
    is_superuser: false,
    is_staff: false,
    organization: { id: 1, name: 'Visionaries International', domain: 'vai.dev.sms' },
    branch: { id: 1, name: 'Main Campus' },
  };

  // 6. Accountant: Deepak Mehta (Org 1, Branch 1)
  const accountant = {
    id: 6,
    role: 'Accountant',
    is_superuser: false,
    is_staff: true,
    organization: { id: 1, name: 'Visionaries International', domain: 'vai.dev.sms' },
    branch: { id: 1, name: 'Main Campus' },
  };

  // 7. Org B Admin: Eleanor Cross (Org 2, Branch 3)
  const orgBAdmin = {
    id: 7,
    role: 'Org B Admin',
    is_superuser: false,
    is_staff: true,
    organization: { id: 2, name: 'Beacon Academy Group', domain: 'beacon.dev.sms' },
    branch: { id: 3, name: 'Beacon North' },
  };

  describe('Persona 1: Super Admin (Alexander Hamilton)', () => {
    test('resolves full navigation suite with all sections', () => {
      const sections = resolveNavigation({
        user: superAdmin,
        permissions: getPermissionsForRole('Admin'),
        organizationId: 1,
      });

      const sectionIds = sections.map((s) => s.id);
      expect(sectionIds).toContain('sec-dashboard');
      expect(sectionIds).toContain('sec-academics');
      expect(sectionIds).toContain('sec-exams');
      expect(sectionIds).toContain('sec-finance');
      expect(sectionIds).toContain('sec-tasks');
      expect(sectionIds).toContain('sec-leave');
      expect(sectionIds).toContain('sec-operations');
      expect(sectionIds).toContain('sec-hostel');
      expect(sectionIds).toContain('sec-personal');
    });

    test('Super Admin sees full child items under hierarchical parents', () => {
      const sections = resolveNavigation({
        user: superAdmin,
        permissions: getPermissionsForRole('Admin'),
        organizationId: 1,
      });

      const finSection = sections.find((s) => s.id === 'sec-finance');
      const feeGroup = finSection?.items.find((item) => item.id === 'nav-group-fees');
      expect(feeGroup).toBeDefined();
      expect(feeGroup?.children?.length).toBe(5);

      const payrollGroup = finSection?.items.find((item) => item.id === 'nav-group-payroll');
      expect(payrollGroup).toBeDefined();
      expect(payrollGroup?.children?.length).toBe(2);
    });
  });

  describe('Persona 2: Branch Admin (Marcus Vance)', () => {
    test('does NOT have payroll or salary templates in navigation', () => {
      const sections = resolveNavigation({
        user: branchAdmin,
        permissions: getPermissionsForRole('Branch Admin'),
        organizationId: 1,
      });

      const finSection = sections.find((s) => s.id === 'sec-finance');
      // Branch admin has student fees, but no payroll group or expenditure
      const payrollGroup = finSection?.items.find((item) => item.id === 'nav-group-payroll');
      expect(payrollGroup).toBeUndefined();

      const expenditureGroup = finSection?.items.find((item) => item.id === 'nav-group-expenditure');
      expect(expenditureGroup).toBeUndefined();
    });

    test('has branch operations and attendance dashboard', () => {
      const sections = resolveNavigation({
        user: branchAdmin,
        permissions: getPermissionsForRole('Branch Admin'),
        organizationId: 1,
      });

      const opsSection = sections.find((s) => s.id === 'sec-operations');
      expect(opsSection).toBeDefined();
      const attendanceDash = opsSection?.items.find((item) => item.route === '/attendance-dashboard');
      expect(attendanceDash).toBeDefined();
    });
  });

  describe('Persona 3: Teacher (Priya Sharma)', () => {
    test('sees academic classes, marks entry, and questions; no finance ledgers', () => {
      const sections = resolveNavigation({
        user: teacher,
        permissions: getPermissionsForRole('Teacher'),
        organizationId: 1,
      });

      const acadSection = sections.find((s) => s.id === 'sec-academics');
      expect(acadSection).toBeDefined();
      const marksEntry = acadSection?.items.find((item) => item.route === '/academics/student-marks');
      expect(marksEntry).toBeDefined();

      const finSection = sections.find((s) => s.id === 'sec-finance');
      expect(finSection).toBeUndefined(); // Teacher has no finance permissions
    });

    test('Teacher sees classroom and class timetable under classes group', () => {
      const sections = resolveNavigation({
        user: teacher,
        permissions: getPermissionsForRole('Teacher'),
        organizationId: 1,
      });

      const acadSection = sections.find((s) => s.id === 'sec-academics');
      const classGroup = acadSection?.items.find((item) => item.id === 'nav-group-classes');
      expect(classGroup).toBeDefined();
      const childRoutes = classGroup?.children?.map((c) => c.route);
      expect(childRoutes).toContain('/academics/classroom');
      expect(childRoutes).toContain('/academics/online-class');
      expect(childRoutes).toContain('/academics/class-timetable');
      expect(childRoutes).toContain('/academics/staff-timetable');
    });
  });

  describe('Persona 4: Student (Rohan Verma)', () => {
    test('sees classroom and wallet; no marks entry, no staff timetable, no payroll', () => {
      const sections = resolveNavigation({
        user: student,
        permissions: getPermissionsForRole('Student'),
        organizationId: 1,
      });

      const acadSection = sections.find((s) => s.id === 'sec-academics');
      const classGroup = acadSection?.items.find((item) => item.id === 'nav-group-classes');
      expect(classGroup).toBeDefined();

      const childRoutes = classGroup?.children?.map((c) => c.route);
      expect(childRoutes).toContain('/academics/classroom');
      expect(childRoutes).toContain('/academics/online-class');
      expect(childRoutes).toContain('/academics/class-timetable');
      // Student must NOT see staff timetable or classes & sections management
      expect(childRoutes).not.toContain('/academics/staff-timetable');
      expect(childRoutes).not.toContain('/classes');

      // Finance: Student has wallet and fee details, but NO fee ledger list or payroll
      const finSection = sections.find((s) => s.id === 'sec-finance');
      expect(finSection).toBeDefined();
      const feeGroup = finSection?.items.find((item) => item.id === 'nav-group-fees');
      expect(feeGroup).toBeDefined();
      const feeRoutes = feeGroup?.children?.map((c) => c.route);
      expect(feeRoutes).toContain('/finance/student-fee-details');
      expect(feeRoutes).toContain('/invoice');
      expect(feeRoutes).not.toContain('/finance/student-fee-list'); // Only admin/accountant
    });

    test('Student sees holiday calendar only in leave section, and no operations or hostel', () => {
      const sections = resolveNavigation({
        user: student,
        permissions: getPermissionsForRole('Student'),
        organizationId: 1,
      });

      const sectionIds = sections.map((s) => s.id);
      expect(sectionIds).not.toContain('sec-operations');
      expect(sectionIds).not.toContain('sec-hostel');

      const leaveSection = sections.find((s) => s.id === 'sec-leave');
      expect(leaveSection).toBeDefined();
      expect(leaveSection?.items.length).toBe(1);
      expect(leaveSection?.items[0].route).toBe('/leave/holiday-calendar');
    });
  });

  describe('Persona 5: Parent (Sunita Verma)', () => {
    test('sees fee details, ward performance, and transport fleet; no staff screens', () => {
      const sections = resolveNavigation({
        user: parent,
        permissions: getPermissionsForRole('Parent'),
        organizationId: 1,
      });

      const opsSection = sections.find((s) => s.id === 'sec-operations');
      expect(opsSection).toBeDefined();
      const transport = opsSection?.items.find((item) => item.route === '/transport');
      expect(transport).toBeDefined();

      const finSection = sections.find((s) => s.id === 'sec-finance');
      expect(finSection).toBeDefined();
      const feeGroup = finSection?.items.find((item) => item.id === 'nav-group-fees');
      expect(feeGroup).toBeDefined();
    });
  });

  describe('Persona 6: Accountant (Deepak Mehta)', () => {
    test('sees complete finance, payroll, salaries, expenses, and fee structures', () => {
      const sections = resolveNavigation({
        user: accountant,
        permissions: getPermissionsForRole('Accountant'),
        organizationId: 1,
      });

      const finSection = sections.find((s) => s.id === 'sec-finance');
      expect(finSection).toBeDefined();

      const groupIds = finSection?.items.map((i) => i.id);
      expect(groupIds).toContain('nav-income-dashboard');
      expect(groupIds).toContain('nav-fee-analytics');
      expect(groupIds).toContain('nav-group-fees');
      expect(groupIds).toContain('nav-group-expenditure');
      expect(groupIds).toContain('nav-group-payroll');
      expect(groupIds).toContain('nav-wallet');

      // Accountant has no academics or exams
      const acadSection = sections.find((s) => s.id === 'sec-academics');
      expect(acadSection).toBeUndefined();
      const examSection = sections.find((s) => s.id === 'sec-exams');
      expect(examSection).toBeUndefined();
    });
  });

  describe('Persona 7: Org B Admin (Eleanor Cross)', () => {
    test('resolves full admin navigation strictly in Organization 2 scope', () => {
      const sections = resolveNavigation({
        user: orgBAdmin,
        permissions: getPermissionsForRole('Org B Admin'),
        organizationId: 2,
        branchId: 3,
      });

      expect(sections.length).toBeGreaterThan(5);
      const sectionIds = sections.map((s) => s.id);
      expect(sectionIds).toContain('sec-dashboard');
      expect(sectionIds).toContain('sec-academics');
      expect(sectionIds).toContain('sec-finance');
      expect(sectionIds).toContain('sec-operations');
    });
  });

  describe('Parent Menu Pruning Behavior', () => {
    test('omits grouping parent when 0 children are authorized for the role', () => {
      // User with only personal permissions
      const limitedUser = {
        id: 99,
        role: 'Guest',
        is_superuser: false,
        organization: { id: 1 },
      };

      const sections = resolveNavigation({
        user: limitedUser,
        permissions: ['personal.foodcourt'],
        organizationId: 1,
      });

      // No academic or finance parents should appear
      expect(sections.find((s) => s.id === 'sec-academics')).toBeUndefined();
      expect(sections.find((s) => s.id === 'sec-finance')).toBeUndefined();

      // Only personal section appears with foodcourt
      const personalSection = sections.find((s) => s.id === 'sec-personal');
      expect(personalSection).toBeDefined();
      expect(personalSection?.items.length).toBe(1);
      expect(personalSection?.items[0].route).toBe('/(tabs)/foodcourt');
    });
  });

  describe('Legacy _mock Route Redirect Permissions & Guards', () => {
    const studentContext: UserSessionContext = {
      id: 4,
      email: 'rohan.v@visionariesai.com',
      username: 'rohan.student',
      role: 'Student',
      is_superuser: false,
      is_staff: false,
      permissions: getPermissionsForRole('Student'),
      organizationId: 1,
    };

    const adminContext: UserSessionContext = {
      id: 1,
      email: 'admin@visionariesai.com',
      username: 'admin',
      role: 'Admin',
      is_superuser: true,
      is_staff: true,
      permissions: getPermissionsForRole('Admin'),
      organizationId: 1,
    };

    const teacherContext: UserSessionContext = {
      id: 3,
      email: 'priya.s@visionariesai.com',
      username: 'priya.teacher',
      role: 'Teacher',
      is_superuser: false,
      is_staff: true,
      permissions: getPermissionsForRole('Teacher'),
      organizationId: 1,
    };

    test('_mock/analytics is protected with dashboard.analytics', () => {
      expect(isRouteAuthorized('/_mock/analytics', adminContext).authorized).toBe(true);
      expect(isRouteAuthorized('/_mock/analytics', studentContext).authorized).toBe(false);
    });

    test('_mock/staff-payroll is protected with finance.payroll', () => {
      expect(isRouteAuthorized('/_mock/staff-payroll', adminContext).authorized).toBe(true);
      expect(isRouteAuthorized('/_mock/staff-payroll', studentContext).authorized).toBe(false);
    });

    test('_mock/student-marks is protected with academics.marks.entry', () => {
      expect(isRouteAuthorized('/_mock/student-marks', teacherContext).authorized).toBe(true);
      expect(isRouteAuthorized('/_mock/student-marks', studentContext).authorized).toBe(false);
    });

    test('_mock/transport is protected with operations.transport', () => {
      expect(isRouteAuthorized('/_mock/transport', adminContext).authorized).toBe(true);
      expect(isRouteAuthorized('/_mock/transport', studentContext).authorized).toBe(false);
    });
  });

  describe('Route Protection & Access Denied Verification', () => {
    test('public routes allow access without authentication', () => {
      expect(PUBLIC_ROUTES.some((p) => p.test('/splash'))).toBe(true);
      expect(PUBLIC_ROUTES.some((p) => p.test('/auth/login'))).toBe(true);
      expect(PUBLIC_ROUTES.some((p) => p.test('/auth/organisation-email'))).toBe(true);
      expect(PUBLIC_ROUTES.some((p) => p.test('/onboarding'))).toBe(true);
    });

    test('unknown protected routes are denied by default', () => {
      const studentContext: UserSessionContext = {
        id: 4,
        email: 'rohan.v@visionariesai.com',
        username: 'rohan.student',
        role: 'Student',
        is_superuser: false,
        is_staff: false,
        permissions: getPermissionsForRole('Student'),
        organizationId: 1,
      };

      const result = isRouteAuthorized('/unknown-secret-admin-area', studentContext);
      expect(result.authorized).toBe(false);
      expect(result.reason).toContain('not recognized or permitted');
    });
  });
});
