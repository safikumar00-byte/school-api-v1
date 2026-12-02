/**
 * Auth Middleware with Role-Based Permission & Multi-Tenant Organization Guard
 * Enforces authentication, role authorization, and tenant isolation in mock backend
 */

const { mockAdminUser } = require('../auth-preview/mock-user');
const { getPersonaByToken, MOCK_PERSONAS } = require('../auth-preview/mock-personas');

const PUBLIC_API_PREFIXES = [
  '/api/organisations/validate-email',
  '/api/get-token',
  '/api/mock-auth',
  '/health',
];

function authMiddleware(req, res, next) {
  // Normalize path across root and /api mounted prefixes
  const normalizedPath = req.baseUrl ? (req.baseUrl + req.path) : req.path;

  // Allow public endpoints
  if (PUBLIC_API_PREFIXES.some((prefix) => normalizedPath.startsWith(prefix))) {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Token ')) {
    req.userToken = authHeader.replace('Token ', '').trim();
  }

  // Resolve user identity from token
  const PERSONA_USER_IDS = {
    admin: 1,
    branch_admin: 10,
    teacher: 12,
    student: 11,
    parent: 14,
    accountant: 15,
    org_b_admin: 16,
  };

  if (req.userToken) {
    const matchedPersona = getPersonaByToken(req.userToken);
    if (matchedPersona) {
      req.persona = matchedPersona;
      req.user = {
        id: PERSONA_USER_IDS[matchedPersona.id] || 2,
        name: matchedPersona.name,
        email: matchedPersona.email,
        username: matchedPersona.id,
        role: matchedPersona.role,
        user_type: matchedPersona.user_type,
        is_superuser: Boolean(matchedPersona.is_superuser),
        is_staff: Boolean(matchedPersona.is_staff),
        is_active: true,
        organization: matchedPersona.organization,
        branch: matchedPersona.branch,
        permissions: matchedPersona.permissions,
      };
    } else if (req.userToken === 'mock-preview-token-admin-2026' || req.userToken === 'mock-token-admin-12345') {
      req.user = mockAdminUser;
      req.persona = mockAdminUser;
    } else {
      // Invalid or expired token
      return res.status(401).json({
        detail: 'Invalid or expired token.',
      });
    }
  } else {
    // Unauthenticated request to protected endpoint -> 401 Unauthorized
    return res.status(401).json({
      detail: 'Authentication credentials were not provided.',
    });
  }

  // --- API Authorization Guards ---
  const userRole = (req.user?.role || '').toLowerCase();
  const isSuperuser = Boolean(req.user?.is_superuser);

  if (!isSuperuser) {
    // 1. Staff and User Management Protection (/api/users/, /api/groups/, /api/designations/)
    const isUserManagement =
      (normalizedPath.startsWith('/api/users') && !normalizedPath.startsWith('/api/users/me')) ||
      normalizedPath.startsWith('/api/groups') ||
      normalizedPath.startsWith('/api/designations');

    if (isUserManagement) {
      if (userRole === 'student' || userRole === 'parent' || userRole === 'teacher') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to manage or inspect user directory.`,
        });
      }
    }

    // 2. Sensitive Finance & Payroll Endpoints (/api/finance/, /api/expenses/, /api/salary-templates/, /api/fees/)
    const isSensitiveFinance =
      normalizedPath.startsWith('/api/expenses') ||
      normalizedPath.startsWith('/api/expenditure') ||
      normalizedPath.startsWith('/api/salary-templates') ||
      normalizedPath.startsWith('/api/salary-categories') ||
      normalizedPath.startsWith('/api/finance/') ||
      normalizedPath.startsWith('/api/fees') ||
      normalizedPath.startsWith('/api/fee-') ||
      normalizedPath.startsWith('/api/total-fee-summary') ||
      normalizedPath.startsWith('/api/invoices');

    if (isSensitiveFinance) {
      const hasFinancePermission = Boolean(req.user?.permissions?.canManageFinance);
      if (!hasFinancePermission && userRole !== 'accountant') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to access finance records.`,
        });
      }
    }

    // 3. Inventory and Stationery Protection (/api/inventory/, /api/stationary/)
    const isInventoryModule =
      normalizedPath.startsWith('/api/inventory') ||
      normalizedPath.startsWith('/api/inventory-dashboard') ||
      normalizedPath.startsWith('/api/inventory-types') ||
      normalizedPath.startsWith('/api/inventory-tracking') ||
      normalizedPath.startsWith('/api/stationary');

    if (isInventoryModule) {
      if (userRole === 'student' || userRole === 'parent') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to access inventory management.`,
        });
      }
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && (userRole === 'accountant' || userRole === 'teacher')) {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' cannot modify inventory or stationery records.`,
        });
      }
    }

    // 4. Hostel Management & Visitor Logs (/api/hostel-)
    const isHostelModule =
      normalizedPath.startsWith('/api/hostel-rooms') ||
      normalizedPath.startsWith('/api/hostel-beds') ||
      normalizedPath.startsWith('/api/hostel-bookings') ||
      normalizedPath.startsWith('/api/hostel-visitors') ||
      normalizedPath.startsWith('/api/hostel-mealplans') ||
      normalizedPath.startsWith('/api/hostel-meal-plans') ||
      normalizedPath.startsWith('/api/hostel-products');

    if (isHostelModule) {
      if (userRole === 'student' || userRole === 'parent') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to manage hostel facilities or visitor records.`,
        });
      }
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && (userRole === 'teacher' || userRole === 'accountant')) {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to modify hostel records.`,
        });
      }
    }

    // 4b. Transport Management Protection
    const isTransportModule =
      normalizedPath.startsWith('/api/transport-') ||
      normalizedPath.startsWith('/api/vehicles') ||
      normalizedPath.startsWith('/api/trips') ||
      normalizedPath.startsWith('/api/drivers');

    if (isTransportModule && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (userRole === 'student' || userRole === 'parent' || userRole === 'teacher' || userRole === 'accountant') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' cannot modify transport fleet, routes, or assignments.`,
        });
      }
    }

    // 4c. Leave Management & Approval Protection
    const isLeaveModule =
      normalizedPath.startsWith('/api/leave') ||
      normalizedPath.startsWith('/api/annual-leave-quotas');

    if (isLeaveModule) {
      if (userRole === 'student' || userRole === 'parent') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to access staff leave management.`,
        });
      }
      const isLeaveApproval =
        normalizedPath.includes('/approve') ||
        normalizedPath.startsWith('/api/leave-quotas') ||
        normalizedPath.startsWith('/api/annual-leave-quotas');
      if (isLeaveApproval && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && userRole !== 'admin') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to approve leaves or edit leave quotas.`,
        });
      }
      if (['PATCH', 'PUT'].includes(req.method) && req.body && ['approved', 'rejected'].includes(String(req.body.status || '').toLowerCase()) && userRole !== 'admin') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Only administrators can approve or reject leave requests.`,
        });
      }
    }

    if ((normalizedPath.startsWith('/api/holiday-calendar') || normalizedPath.startsWith('/api/holidays')) && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (userRole !== 'admin') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Only administrators can modify the holiday calendar.`,
        });
      }
    }

    // 5. Staff Attendance Protection (/api/staff-attendance/)
    if (normalizedPath.startsWith('/api/staff-attendance')) {
      if (userRole === 'student' || userRole === 'parent') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to inspect staff attendance.`,
        });
      }
    }

    // 6. Academic, Attendance & Examination Guards (Student/Parent/Accountant protection)
    const isAcademicMutationTarget =
      normalizedPath.startsWith('/api/attendance') ||
      normalizedPath.startsWith('/api/class-attendance') ||
      normalizedPath.startsWith('/api/bulk-attendance') ||
      normalizedPath.startsWith('/api/student-exam-marks') ||
      normalizedPath.startsWith('/api/student-marks') ||
      normalizedPath.startsWith('/api/exam-timetable') ||
      normalizedPath.startsWith('/api/exams') ||
      normalizedPath.startsWith('/api/questions') ||
      normalizedPath.startsWith('/api/classes') ||
      normalizedPath.startsWith('/api/classrooms') ||
      normalizedPath.startsWith('/api/online-classes') ||
      normalizedPath.startsWith('/api/period') ||
      normalizedPath.startsWith('/api/class-timetable');

    if (isAcademicMutationTarget && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (userRole === 'student' || userRole === 'parent' || userRole === 'accountant') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to modify academic, attendance, or examination records.`,
        });
      }
    }

    if (normalizedPath.startsWith('/api/questions') || normalizedPath.startsWith('/api/teacher-performance')) {
      if (userRole === 'student' || userRole === 'parent') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to view question banks or teacher evaluations.`,
        });
      }
    }

    // 7. Tasks & Submissions Mutation Guard
    if (normalizedPath.startsWith('/api/tasks') || normalizedPath.startsWith('/api/tasks_create')) {
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && (userRole === 'student' || userRole === 'parent' || userRole === 'accountant')) {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to modify task assignments.`,
        });
      }
    }
    if (normalizedPath.startsWith('/api/task-submissions')) {
      if (['PUT', 'PATCH', 'DELETE'].includes(req.method) && (userRole === 'student' || userRole === 'parent' || userRole === 'accountant')) {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to review or delete task submissions.`,
        });
      }
      if (req.method === 'POST' && (userRole === 'parent' || userRole === 'accountant')) {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' cannot submit tasks.`,
        });
      }
    }

    // 7. Organization & Branch Administrative Mutation Guard
    const isOrgAdminModule =
      normalizedPath.startsWith('/api/branches') ||
      normalizedPath.startsWith('/api/departments') ||
      normalizedPath.startsWith('/api/academic-years');

    if (isOrgAdminModule && (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH' || req.method === 'DELETE')) {
      if (userRole === 'student' || userRole === 'parent' || userRole === 'teacher') {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Role '${req.user?.role}' is not authorized to modify organizational or academic structure.`,
        });
      }
    }

    // 7b. Communications, Events, Announcements & Campus Life Guards
    const isAnnouncementMutation =
      normalizedPath.startsWith('/api/announcements') &&
      !normalizedPath.endsWith('/mark-read') &&
      !normalizedPath.endsWith('/mark-read/') &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);

    if (isAnnouncementMutation && !['admin', 'branch_admin', 'teacher'].includes(userRole)) {
      return res.status(403).json({
        error: 'Forbidden',
        detail: `Access denied. Role '${req.user?.role}' cannot publish, edit, or delete announcements.`,
      });
    }

    const isEventMutation =
      normalizedPath.startsWith('/api/events') &&
      !normalizedPath.includes('/rsvp') &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);

    if (isEventMutation && !['admin', 'branch_admin', 'teacher'].includes(userRole)) {
      return res.status(403).json({
        error: 'Forbidden',
        detail: `Access denied. Role '${req.user?.role}' cannot create, edit, or delete calendar events.`,
      });
    }

    const isCampusAdminWrite =
      ((normalizedPath.startsWith('/api/foodcourt/menu') ||
        (normalizedPath.startsWith('/api/sports/teams') && !normalizedPath.includes('/join')) ||
        normalizedPath.startsWith('/api/sports/matches')) &&
        ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method));

    if (isCampusAdminWrite && !['admin', 'branch_admin', 'teacher'].includes(userRole)) {
      return res.status(403).json({
        error: 'Forbidden',
        detail: `Access denied. Role '${req.user?.role}' cannot manage cafeteria menus or sports fixtures.`,
      });
    }

    // 8. Multi-Tenant Organization Scope Isolation
    // If requesting with Org B token (Org 2), reject queries attempting to target Org 1
    const targetOrg = req.query.organization || req.query.organisation || req.headers['x-organization-id'];
    if (targetOrg && req.user?.organization?.id) {
      const requestedOrgId = parseInt(targetOrg, 10);
      if (!isNaN(requestedOrgId) && requestedOrgId !== req.user.organization.id) {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. Cross-tenant request blocked between Organization ${req.user.organization.id} and ${requestedOrgId}.`,
        });
      }
    }

    // 9. Branch Scope Isolation
    const targetBranch = req.query.branch;
    if (targetBranch && req.user?.branch?.id && !req.user?.permissions?.canViewAllBranches) {
      const requestedBranchId = parseInt(targetBranch, 10);
      if (!isNaN(requestedBranchId) && requestedBranchId !== req.user.branch.id) {
        return res.status(403).json({
          error: 'Forbidden',
          detail: `Access denied. User is restricted to Branch ${req.user.branch.id} and cannot access Branch ${requestedBranchId}.`,
        });
      }
    }
  }

  next();
}

module.exports = authMiddleware;
