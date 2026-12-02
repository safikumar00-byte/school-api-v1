/**
 * Comprehensive Backend Security Authorization & Isolation Verification
 * Tests all 9 endpoint families across 5 critical security dimensions:
 * 1. Unauthenticated Request (401)
 * 2. Authorized Role Access (200/201)
 * 3. Unauthorized Role Access (403)
 * 4. Cross-Tenant Organization Request (403)
 * 5. Cross-Branch Isolation Request (403)
 */

const http = require('http');

const TOKENS = {
  admin: 'mock-token-admin-Hamilton-2026',
  branch_admin: 'mock-token-branchadmin-Vance-2026',
  teacher: 'mock-token-teacher-Sharma-2026',
  student: 'mock-token-student-Verma-2026',
  parent: 'mock-token-parent-Verma-2026',
  accountant: 'mock-token-accountant-Mehta-2026',
  org_b_admin: 'mock-token-orgB-Cross-2026',
};

function request(path, token = null, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 8000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };
    if (token) {
      options.headers['Authorization'] = `Token ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data || '{}') });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

const TEST_SUITE = [
  // ==========================================
  // FAMILY 1: Student Records & Student Details
  // ==========================================
  {
    family: '1. Student Records',
    desc: 'Unauthenticated access to student details',
    endpoint: '/api/student-details/1/',
    persona: 'unauthenticated',
    method: 'GET',
    expectedStatus: 401,
  },
  {
    family: '1. Student Records',
    desc: 'Authorized teacher access to student details',
    endpoint: '/api/student-details/1/',
    persona: 'teacher',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '1. Student Records',
    desc: 'Authorized admin access to student details',
    endpoint: '/api/student-details/1/',
    persona: 'admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '1. Student Records',
    desc: 'Cross-tenant access: Org B Admin accessing Org 1 student',
    endpoint: '/api/student-details/1/',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '1. Student Records',
    desc: 'Cross-tenant query parameter targeting Org 1',
    endpoint: '/api/student-details/1/?organisation=1',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },

  // ==========================================
  // FAMILY 2: Staff & User Management
  // ==========================================
  {
    family: '2. Staff & User Management',
    desc: 'Unauthenticated access to user directory',
    endpoint: '/api/users/',
    persona: 'unauthenticated',
    method: 'GET',
    expectedStatus: 401,
  },
  {
    family: '2. Staff & User Management',
    desc: 'Authorized Admin access to user directory',
    endpoint: '/api/users/',
    persona: 'admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '2. Staff & User Management',
    desc: 'Authorized Branch Admin access to branch user directory',
    endpoint: '/api/users/',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '2. Staff & User Management',
    desc: 'Unauthorized Student access to user directory',
    endpoint: '/api/users/',
    persona: 'student',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '2. Staff & User Management',
    desc: 'Unauthorized Parent access to user directory',
    endpoint: '/api/users/',
    persona: 'parent',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '2. Staff & User Management',
    desc: 'Unauthorized Teacher access to user directory',
    endpoint: '/api/users/',
    persona: 'teacher',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '2. Staff & User Management',
    desc: 'Cross-branch request: Branch Admin querying Branch 2 users',
    endpoint: '/api/users/?branch=2',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '2. Staff & User Management',
    desc: 'Cross-tenant request: Org B Admin targeting Org 1 users',
    endpoint: '/api/users/?organisation=1',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },

  // ==========================================
  // FAMILY 3: Fees, Fee Details & Invoices
  // ==========================================
  {
    family: '3. Fees & Invoices',
    desc: 'Unauthenticated access to central fees summary',
    endpoint: '/api/fee-summary/',
    persona: 'unauthenticated',
    method: 'GET',
    expectedStatus: 401,
  },
  {
    family: '3. Fees & Invoices',
    desc: 'Authorized Accountant access to fee summary',
    endpoint: '/api/fee-summary/',
    persona: 'accountant',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '3. Fees & Invoices',
    desc: 'Authorized Admin access to fee summary',
    endpoint: '/api/fee-summary/',
    persona: 'admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '3. Fees & Invoices',
    desc: 'Unauthorized Student access to central fee summary',
    endpoint: '/api/fee-summary/',
    persona: 'student',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '3. Fees & Invoices',
    desc: 'Unauthorized Teacher access to central invoices',
    endpoint: '/api/invoices/',
    persona: 'teacher',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '3. Fees & Invoices',
    desc: 'Cross-tenant request: Org B Admin querying Org 1 fees',
    endpoint: '/api/fee-summary/?organisation=1',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '3. Fees & Invoices',
    desc: 'Cross-branch request: Branch Admin querying Branch 2 fees',
    endpoint: '/api/fee-summary/?branch=2',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 403,
  },

  // ==========================================
  // FAMILY 4: Payroll, Salaries & Salary Templates
  // ==========================================
  {
    family: '4. Payroll & Salaries',
    desc: 'Unauthenticated access to salary templates',
    endpoint: '/api/salary-templates/grouped/',
    persona: 'unauthenticated',
    method: 'GET',
    expectedStatus: 401,
  },
  {
    family: '4. Payroll & Salaries',
    desc: 'Authorized Accountant access to salary templates',
    endpoint: '/api/salary-templates/grouped/',
    persona: 'accountant',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '4. Payroll & Salaries',
    desc: 'Unauthorized Branch Admin access to central salary templates',
    endpoint: '/api/salary-templates/grouped/',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '4. Payroll & Salaries',
    desc: 'Unauthorized Teacher access to school expenditures',
    endpoint: '/api/expenditure/',
    persona: 'teacher',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '4. Payroll & Salaries',
    desc: 'Unauthorized Student access to expenditures',
    endpoint: '/api/expenditure/',
    persona: 'student',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '4. Payroll & Salaries',
    desc: 'Cross-tenant request: Org B Admin querying Org 1 expenditures',
    endpoint: '/api/expenditure/?organisation=1',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },

  // ==========================================
  // FAMILY 5: Inventory & Stationery
  // ==========================================
  {
    family: '5. Inventory & Stationery',
    desc: 'Unauthenticated access to inventory catalog',
    endpoint: '/api/inventory/',
    persona: 'unauthenticated',
    method: 'GET',
    expectedStatus: 401,
  },
  {
    family: '5. Inventory & Stationery',
    desc: 'Authorized Admin access to inventory catalog',
    endpoint: '/api/inventory/',
    persona: 'admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '5. Inventory & Stationery',
    desc: 'Authorized Branch Admin access to inventory catalog',
    endpoint: '/api/inventory/',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '5. Inventory & Stationery',
    desc: 'Unauthorized Student access to inventory catalog',
    endpoint: '/api/inventory/',
    persona: 'student',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '5. Inventory & Stationery',
    desc: 'Unauthorized Parent access to stationery inventory',
    endpoint: '/api/stationary/',
    persona: 'parent',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '5. Inventory & Stationery',
    desc: 'Cross-tenant request: Org B Admin querying Org 1 inventory',
    endpoint: '/api/inventory/?organisation=1',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '5. Inventory & Stationery',
    desc: 'Cross-branch request: Branch Admin querying Branch 2 inventory',
    endpoint: '/api/inventory/?branch=2',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 403,
  },

  // ==========================================
  // FAMILY 6: Hostel Rooms, Bookings & Visitors
  // ==========================================
  {
    family: '6. Hostel Management',
    desc: 'Unauthenticated access to hostel rooms',
    endpoint: '/api/hostel-rooms/',
    persona: 'unauthenticated',
    method: 'GET',
    expectedStatus: 401,
  },
  {
    family: '6. Hostel Management',
    desc: 'Authorized Admin access to hostel rooms',
    endpoint: '/api/hostel-rooms/',
    persona: 'admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '6. Hostel Management',
    desc: 'Authorized Branch Admin access to hostel rooms',
    endpoint: '/api/hostel-rooms/',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '6. Hostel Management',
    desc: 'Unauthorized Student access to hostel visitor logs',
    endpoint: '/api/hostel-visitors/',
    persona: 'student',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '6. Hostel Management',
    desc: 'Unauthorized Parent access to hostel visitor logs',
    endpoint: '/api/hostel-visitors/',
    persona: 'parent',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '6. Hostel Management',
    desc: 'Cross-tenant request: Org B Admin querying Org 1 hostel rooms',
    endpoint: '/api/hostel-rooms/?organisation=1',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '6. Hostel Management',
    desc: 'Cross-branch request: Branch Admin querying Branch 2 hostel rooms',
    endpoint: '/api/hostel-rooms/?branch=2',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 403,
  },

  // ==========================================
  // FAMILY 7: Attendance & Staff Attendance
  // ==========================================
  {
    family: '7. Attendance Records',
    desc: 'Unauthenticated access to staff attendance',
    endpoint: '/api/staff-attendance/',
    persona: 'unauthenticated',
    method: 'GET',
    expectedStatus: 401,
  },
  {
    family: '7. Attendance Records',
    desc: 'Authorized Teacher access to staff attendance',
    endpoint: '/api/staff-attendance/',
    persona: 'teacher',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '7. Attendance Records',
    desc: 'Unauthorized Student access to staff attendance',
    endpoint: '/api/staff-attendance/',
    persona: 'student',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '7. Attendance Records',
    desc: 'Unauthorized Parent access to staff attendance',
    endpoint: '/api/staff-attendance/',
    persona: 'parent',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '7. Attendance Records',
    desc: 'Authorized Branch Admin access to Branch 1 attendance',
    endpoint: '/api/attendance/?branch=1',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '7. Attendance Records',
    desc: 'Cross-branch request: Branch Admin querying Branch 2 attendance',
    endpoint: '/api/attendance/?branch=2',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '7. Attendance Records',
    desc: 'Cross-tenant request: Org B Admin querying Org 1 attendance',
    endpoint: '/api/attendance/?organisation=1',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },

  // ==========================================
  // FAMILY 8: Tasks & Submissions
  // ==========================================
  {
    family: '8. Tasks & Submissions',
    desc: 'Unauthenticated access to tasks list',
    endpoint: '/api/tasks/',
    persona: 'unauthenticated',
    method: 'GET',
    expectedStatus: 401,
  },
  {
    family: '8. Tasks & Submissions',
    desc: 'Authorized Teacher access to tasks list',
    endpoint: '/api/tasks/',
    persona: 'teacher',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '8. Tasks & Submissions',
    desc: 'Authorized Student access to tasks list',
    endpoint: '/api/tasks/',
    persona: 'student',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '8. Tasks & Submissions',
    desc: 'Unauthorized mutation: Student attempting to delete task',
    endpoint: '/api/tasks/1/',
    persona: 'student',
    method: 'DELETE',
    expectedStatus: 403,
  },
  {
    family: '8. Tasks & Submissions',
    desc: 'Cross-branch request: Branch Admin querying Branch 2 tasks',
    endpoint: '/api/tasks/?branch=2',
    persona: 'branch_admin',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '8. Tasks & Submissions',
    desc: 'Cross-tenant request: Org B Admin querying Org 1 tasks',
    endpoint: '/api/tasks/?organisation=1',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },

  // ==========================================
  // FAMILY 9: Organization & Branch Management
  // ==========================================
  {
    family: '9. Org & Branch Management',
    desc: 'Unauthenticated access to branches list',
    endpoint: '/api/branches/',
    persona: 'unauthenticated',
    method: 'GET',
    expectedStatus: 401,
  },
  {
    family: '9. Org & Branch Management',
    desc: 'Authorized Admin access to branches',
    endpoint: '/api/branches/',
    persona: 'admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '9. Org & Branch Management',
    desc: 'Authorized Org B Admin access to own branches (scoped to Org 2)',
    endpoint: '/api/branches/',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 200,
  },
  {
    family: '9. Org & Branch Management',
    desc: 'Unauthorized mutation: Student creating a branch',
    endpoint: '/api/branches/',
    persona: 'student',
    method: 'POST',
    body: { name: 'Unauthorized Student Campus' },
    expectedStatus: 403,
  },
  {
    family: '9. Org & Branch Management',
    desc: 'Unauthorized mutation: Teacher modifying departments',
    endpoint: '/api/departments/',
    persona: 'teacher',
    method: 'POST',
    body: { name: 'Unauthorized Dept' },
    expectedStatus: 403,
  },
  {
    family: '9. Org & Branch Management',
    desc: 'Cross-tenant direct ID access: Org B Admin fetching Org 1 Branch 1',
    endpoint: '/api/branches/1/',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },
  {
    family: '9. Org & Branch Management',
    desc: 'Cross-tenant query parameter: Org B Admin targeting Org 1',
    endpoint: '/api/branches/?organisation=1',
    persona: 'org_b_admin',
    method: 'GET',
    expectedStatus: 403,
  },
];

async function runComprehensiveAudit() {
  console.log('========================================================================');
  console.log('  VisionariesAI Mock Backend - Comprehensive Security Verification Suite');
  console.log('  Covering 9 Endpoint Families Across 5 Critical Security Dimensions   ');
  console.log('========================================================================\n');

  const results = [];

  for (const t of TEST_SUITE) {
    const token = t.persona === 'unauthenticated' ? null : TOKENS[t.persona];
    const res = await request(t.endpoint, token, t.method, t.body);
    const passed = res.status === t.expectedStatus;
    const leaked = (t.expectedStatus === 403 || t.expectedStatus === 401) && res.status === 200;

    results.push({
      family: t.family,
      desc: t.desc,
      persona: t.persona,
      endpoint: t.endpoint,
      method: t.method,
      expectedStatus: t.expectedStatus,
      actualStatus: res.status,
      passed,
      dataLeaked: leaked,
      detail: res.data?.detail || res.data?.error || (passed ? 'OK' : JSON.stringify(res.data).slice(0, 80)),
    });

    const statusIcon = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${statusIcon} [${t.family}] (${t.persona.toUpperCase()}) ${t.method} ${t.endpoint} -> Expected: ${t.expectedStatus}, Got: ${res.status}`);
    if (!passed) {
      console.log(`   Description: ${t.desc}`);
      console.log(`   Response: ${JSON.stringify(res.data)}`);
    }
  }

  const passedCount = results.filter((r) => r.passed).length;
  const allPassed = passedCount === results.length;
  console.log(`\n========================================================================`);
  console.log(`Final Result: ${allPassed ? 'ALL TESTS PASSED' : 'SOME TESTS FAILED'} (${passedCount}/${results.length} Passed)`);
  console.log(`Data Leakage Incidents: ${results.filter((r) => r.dataLeaked).length}`);
  console.log(`========================================================================\n`);

  const fs = require('fs');
  fs.writeFileSync('scratch/comprehensive-security-results.json', JSON.stringify(results, null, 2));
  return results;
}

runComprehensiveAudit().catch(console.error);
