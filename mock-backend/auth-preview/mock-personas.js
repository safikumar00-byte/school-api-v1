/**
 * Development-Only Predefined Role & Domain Personas
 * Powers the Mock Preview Persona Switcher for multi-role QA and Domain Isolation
 */

const MOCK_PERSONAS = [
  {
    id: 'admin',
    name: 'Alexander Hamilton',
    title: 'Super Administrator',
    badge: '👑 Super Admin',
    role: 'Admin',
    user_type: 'admin',
    email: 'admin@visionariesai.com',
    token: 'mock-token-admin-Hamilton-2026',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'visionariesai.com',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: true,
    is_staff: true,
    roles: ['Admin', 'Staff', 'Superuser'],
    permissions: {
      canViewAllBranches: true,
      canManageUsers: true,
      canManageFinance: true,
      canManageAcademics: true,
      canViewOwnOnly: false,
    },
  },
  {
    id: 'branch_admin',
    name: 'Marcus Vance',
    title: 'Branch 1 Administrator',
    badge: '🏢 Branch Admin',
    role: 'Admin',
    user_type: 'admin',
    email: 'marcus.v@branch1.school.local',
    token: 'mock-token-branchadmin-Vance-2026',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'branch1.school.local',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: false,
    is_staff: true,
    roles: ['Admin', 'Staff'],
    permissions: {
      canViewAllBranches: false,
      canManageUsers: true,
      canManageFinance: false,
      canManageAcademics: true,
      canViewOwnOnly: false,
    },
  },
  {
    id: 'teacher',
    name: 'Priya Sharma',
    title: 'Senior Mathematics Teacher',
    badge: '🧑‍🏫 Teacher',
    role: 'Teacher',
    user_type: 'teacher',
    email: 'priya.s@visionariesai.com',
    token: 'mock-token-teacher-Sharma-2026',
    defaultLandingRoute: '/academics/staff-timetable',
    accessibleSummary: 'Class schedule, attendance marking, homework, and term grading.',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'visionariesai.com',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: false,
    is_staff: true,
    roles: ['Teacher', 'Staff'],
    permissions: {
      canViewAllBranches: false,
      canManageUsers: false,
      canManageFinance: false,
      canManageAcademics: true,
      canViewOwnOnly: true,
    },
  },
  {
    id: 'student',
    name: 'Rohan Verma',
    title: 'High School Student (Sec A)',
    badge: '🎓 Student',
    role: 'Student',
    user_type: 'student',
    email: 'rohan.v@student.visionariesai.com',
    token: 'mock-token-student-Verma-2026',
    defaultLandingRoute: '/academics/class-timetable',
    accessibleSummary: 'Class timetable, submitted tasks, student wallet, and rewards.',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'student.visionariesai.com',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: false,
    is_staff: false,
    roles: ['Student'],
    permissions: {
      canViewAllBranches: false,
      canManageUsers: false,
      canManageFinance: false,
      canManageAcademics: false,
      canViewOwnOnly: true,
    },
  },
  {
    id: 'parent',
    name: 'Sunita Verma',
    title: 'Parent of Rohan Verma',
    badge: '👨‍👩‍👧 Parent',
    role: 'Parent',
    user_type: 'parent',
    email: 'sunita.verma@parents.local',
    token: 'mock-token-parent-Verma-2026',
    defaultLandingRoute: '/finance/student-fee-list',
    accessibleSummary: 'Ward fee dues, payment history, attendance, and school calendar.',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'parents.local',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: false,
    is_staff: false,
    roles: ['Parent'],
    permissions: {
      canViewAllBranches: false,
      canManageUsers: false,
      canManageFinance: false,
      canManageAcademics: false,
      canViewOwnOnly: true,
    },
  },
  {
    id: 'accountant',
    name: 'Deepak Mehta',
    title: 'School Chief Accountant',
    badge: '💼 Accountant',
    role: 'Accountant',
    user_type: 'staff',
    email: 'deepak.m@finance.visionariesai.com',
    token: 'mock-token-accountant-Mehta-2026',
    defaultLandingRoute: '/finance/expenses-dashboard',
    accessibleSummary: 'Income, expenditure analytics, fee summaries, and payroll templates.',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'finance.visionariesai.com',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: false,
    is_staff: true,
    roles: ['Staff', 'Finance'],
    permissions: {
      canViewAllBranches: true,
      canManageUsers: false,
      canManageFinance: true,
      canManageAcademics: false,
      canViewOwnOnly: false,
    },
  },
  {
    id: 'org_b_admin',
    name: 'Eleanor Cross',
    title: 'Organization B Administrator',
    badge: '🌐 Org B Admin',
    role: 'Admin',
    user_type: 'admin',
    email: 'admin@school-b.org',
    token: 'mock-token-orgB-Cross-2026',
    defaultLandingRoute: '/',
    accessibleSummary: 'Isolated Organization B tenant management and campus administration.',
    organization: {
      id: 2,
      name: 'Horizon Academy (Org B)',
      domain: 'school-b.org',
    },
    branch: {
      id: 3,
      name: 'South Campus (Org B)',
    },
    is_superuser: false,
    is_staff: true,
    roles: ['Admin'],
    permissions: {
      canViewAllBranches: false,
      canManageUsers: true,
      canManageFinance: true,
      canManageAcademics: true,
      canViewOwnOnly: false,
    },
  },
];

function getPersonaById(id) {
  if (!id) return MOCK_PERSONAS[0];
  const cleanId = id.toLowerCase().replace(/[-_]/g, '');
  return (
    MOCK_PERSONAS.find((p) => {
      const pClean = p.id.toLowerCase().replace(/[-_]/g, '');
      return (
        pClean === cleanId ||
        (cleanId === 'teacherpriya' && p.id === 'teacher') ||
        (cleanId === 'studentrohan' && p.id === 'student') ||
        (cleanId === 'parentsunita' && p.id === 'parent') ||
        (cleanId === 'accountantdeepak' && p.id === 'accountant') ||
        (cleanId === 'orgbadmin' && p.id === 'org_b_admin') ||
        (cleanId === 'branchadmin' && p.id === 'branch_admin')
      );
    }) || MOCK_PERSONAS[0]
  );
}

function getPersonaByToken(token) {
  if (!token) return null;
  const clean = token.replace('Token ', '').trim();
  return MOCK_PERSONAS.find((p) => p.token === clean);
}

module.exports = {
  MOCK_PERSONAS,
  getPersonaById,
  getPersonaByToken,
};
