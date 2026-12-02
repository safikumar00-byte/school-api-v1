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

function request(path, token, method = 'GET', body = null) {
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
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data || '{}') });
        } catch {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runAudit() {
  console.log('========================================================================');
  console.log('  VisionariesAI Mock Backend - Comprehensive Security Authorization Audit ');
  console.log('========================================================================\n');

  const testMatrix = [
    // 1. User Management
    {
      category: 'User Management',
      persona: 'student',
      endpoint: '/api/users/',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Student attempting to inspect user directory'
    },
    {
      category: 'User Management',
      persona: 'parent',
      endpoint: '/api/users/',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Parent attempting to inspect user directory'
    },
    {
      category: 'User Management',
      persona: 'teacher',
      endpoint: '/api/users/',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Teacher attempting to inspect user directory'
    },
    {
      category: 'User Management',
      persona: 'admin',
      endpoint: '/api/users/',
      method: 'GET',
      expectedStatus: 200,
      desc: 'Admin authorized access to user directory'
    },

    // 2. Sensitive Finance & Payroll
    {
      category: 'Finance & Payroll',
      persona: 'student',
      endpoint: '/api/expenditure/',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Student attempting to inspect school expenditures'
    },
    {
      category: 'Finance & Payroll',
      persona: 'teacher',
      endpoint: '/api/expenditure/',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Teacher attempting to view school expenditures'
    },
    {
      category: 'Finance & Payroll',
      persona: 'branch_admin',
      endpoint: '/api/salary-templates/grouped/',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Branch Admin restricted from central salary templates'
    },
    {
      category: 'Finance & Payroll',
      persona: 'accountant',
      endpoint: '/api/expenditure/',
      method: 'GET',
      expectedStatus: 200,
      desc: 'Accountant authorized access to expenditures'
    },

    // 3. Attendance & Staff Records
    {
      category: 'Attendance & Staff Records',
      persona: 'student',
      endpoint: '/api/staff-attendance/',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Student attempting to inspect staff attendance'
    },
    {
      category: 'Attendance & Staff Records',
      persona: 'parent',
      endpoint: '/api/staff-attendance/',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Parent attempting to inspect staff attendance'
    },
    {
      category: 'Attendance & Staff Records',
      persona: 'teacher',
      endpoint: '/api/staff-attendance/',
      method: 'GET',
      expectedStatus: 200,
      desc: 'Teacher authorized view of staff attendance'
    },

    // 4. Multi-Tenant Organization Scope (Cross-Tenant)
    {
      category: 'Multi-Tenant Isolation',
      persona: 'org_b_admin',
      endpoint: '/api/branches/?organisation=1',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Org B Admin attempting to query Org 1 branches'
    },
    {
      category: 'Multi-Tenant Isolation',
      persona: 'org_b_admin',
      endpoint: '/api/branches/1/',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Org B Admin attempting to fetch Org 1 Branch 1 by ID'
    },
    {
      category: 'Multi-Tenant Isolation',
      persona: 'org_b_admin',
      endpoint: '/api/branches/',
      method: 'GET',
      expectedStatus: 200,
      desc: 'Org B Admin listing own branches (scoped to Org 2)'
    },

    // 5. Branch Scope Isolation
    {
      category: 'Branch Scope Isolation',
      persona: 'branch_admin',
      endpoint: '/api/attendance/?branch=2',
      method: 'GET',
      expectedStatus: 403,
      desc: 'Branch Admin (Branch 1) accessing Branch 2 attendance'
    },
    {
      category: 'Branch Scope Isolation',
      persona: 'branch_admin',
      endpoint: '/api/attendance/?branch=1',
      method: 'GET',
      expectedStatus: 200,
      desc: 'Branch Admin accessing assigned Branch 1 attendance'
    },

    // 6. Unauthenticated Rejection
    {
      category: 'Unauthenticated Request',
      persona: 'unauthenticated',
      endpoint: '/api/users/',
      method: 'GET',
      expectedStatus: 401,
      desc: 'Unauthenticated request with no token to protected route'
    },
  ];

  const results = [];

  for (const t of testMatrix) {
    const token = t.persona === 'unauthenticated' ? null : TOKENS[t.persona];
    const res = await request(t.endpoint, token, t.method);
    const passed = res.status === t.expectedStatus;
    const leaked = (t.expectedStatus === 403 || t.expectedStatus === 401) && res.status === 200;

    results.push({
      ...t,
      actualStatus: res.status,
      passed,
      dataLeaked: leaked,
      detail: res.data?.detail || res.data?.error || (passed ? 'OK' : JSON.stringify(res.data).slice(0, 80))
    });

    const statusIcon = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${statusIcon} [${t.category}] ${t.persona.toUpperCase()} -> ${t.endpoint} (Expected: ${t.expectedStatus}, Got: ${res.status})`);
    if (!passed) {
      console.log(`   Response: ${JSON.stringify(res.data)}`);
    }
  }

  const allPassed = results.every(r => r.passed);
  console.log(`\nFinal Backend Security Audit Result: ${allPassed ? 'ALL TESTS PASSED' : 'SOME TESTS FAILED'} (${results.filter(r => r.passed).length}/${results.length})`);
  return results;
}

runAudit().then(r => {
  const fs = require('fs');
  fs.writeFileSync('scratch/backend-auth-results.json', JSON.stringify(r, null, 2));
});
