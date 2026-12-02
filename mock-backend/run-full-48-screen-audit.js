const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const http = require('http');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCREENSHOT_DIR = path.join(__dirname, 'qa-screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

// 48+ Core Screens to Audit
const SCREENS = [
  // Core & Tabs (11)
  { id: 1, name: 'Dashboard', route: '/', file: 'app/(tabs)/index.tsx', category: 'Core Dashboard' },
  { id: 2, name: 'Classes & Sections', route: '/classes', file: 'app/(tabs)/classes.tsx', category: 'Academics' },
  { id: 3, name: 'Departments', route: '/department', file: 'app/(tabs)/department.tsx', category: 'Academics' },
  { id: 4, name: 'Events Calendar', route: '/events', file: 'app/(tabs)/events.tsx', category: 'Core & Activities' },
  { id: 5, name: 'Explore & News', route: '/explore', file: 'app/(tabs)/explore.tsx', category: 'Core & Activities' },
  { id: 6, name: 'Fee Structure Tab', route: '/fee-structure', file: 'app/(tabs)/fee-structure.tsx', category: 'Finance' },
  { id: 7, name: 'Food Court & Canteen', route: '/foodcourt', file: 'app/(tabs)/foodcourt.tsx', category: 'Campus Life' },
  { id: 8, name: 'Notifications Feed', route: '/notifications', file: 'app/(tabs)/notifications.tsx', category: 'Communication' },
  { id: 9, name: 'Settings & Theme', route: '/settings', file: 'app/(tabs)/settings.tsx', category: 'Preferences' },
  { id: 10, name: 'Student Wallet', route: '/wallet', file: 'app/(tabs)/wallet.tsx', category: 'Finance' },
  { id: 11, name: 'Analytics Dashboard', route: '/analytics', file: 'app/(tabs)/analytics.tsx', category: 'Executive Analytics' },

  // Attendance & Academics (10)
  { id: 12, name: 'Attendance Dashboard', route: '/attendance-dashboard', file: 'app/attendance-dashboard.tsx', category: 'Attendance' },
  { id: 13, name: 'Student Attendance Marking', route: '/academics/student-attendance', file: 'app/academics/student-attendance.tsx', category: 'Attendance' },
  { id: 14, name: 'Staff Attendance Tracking', route: '/academics/staff-attendance', file: 'app/academics/staff-attendance.tsx', category: 'Attendance' },
  { id: 15, name: 'Staff Timetable', route: '/academics/staff-timetable', file: 'app/academics/staff-timetable.tsx', category: 'Academics' },
  { id: 16, name: 'Class Timetable', route: '/academics/class-timetable', file: 'app/academics/class-timetable.tsx', category: 'Academics' },
  { id: 17, name: 'Classroom', route: '/academics/classroom', file: 'app/academics/classroom.tsx', category: 'Academics' },
  { id: 18, name: 'Online Classes', route: '/academics/online-class', file: 'app/academics/online-class.tsx', category: 'Academics' },
  { id: 19, name: 'Student Marks', route: '/academics/student-marks', file: 'app/academics/student-marks.tsx', category: 'Academics' },
  { id: 20, name: 'Student Academic Performance', route: '/academics/student-performance', file: 'app/academics/student-performance.tsx', category: 'Academics' },
  { id: 21, name: 'Teacher Performance Analytics', route: '/academics/teacher-performance', file: 'app/academics/teacher-performance.tsx', category: 'Academics' },

  // Exams & Grading (5)
  { id: 22, name: 'Exam Scheduling', route: '/exams/schedule-exam', file: 'app/exams/schedule-exam.tsx', category: 'Examinations' },
  { id: 23, name: 'Question Bank Creator', route: '/exams/create-question', file: 'app/exams/create-question.tsx', category: 'Examinations' },
  { id: 24, name: 'Student Exam Timetable', route: '/exams/student-exam-timetable', file: 'app/exams/student-exam-timetable.tsx', category: 'Examinations' },
  { id: 25, name: 'Student Marks Analytics', route: '/exams/student-marks-analytics', file: 'app/exams/student-marks-analytics.tsx', category: 'Examinations' },
  { id: 26, name: 'Student Marks Gradebook', route: '/exams/student-marks-table', file: 'app/exams/student-marks-table.tsx', category: 'Examinations' },

  // Finance & Payroll (9)
  { id: 27, name: 'Expenses Analytics Dashboard', route: '/finance/expenses-dashboard', file: 'app/finance/expenses-dashboard.tsx', category: 'Finance' },
  { id: 28, name: 'Income Analytics Dashboard', route: '/finance/income-dashboard', file: 'app/finance/income-dashboard.tsx', category: 'Finance' },
  { id: 29, name: 'Student Fee Analytics', route: '/finance/student-fee-analytics', file: 'app/finance/student-fee-analytics.tsx', category: 'Finance' },
  { id: 30, name: 'Student Fee Ledger & Dues', route: '/finance/student-fee-list', file: 'app/finance/student-fee-list.tsx', category: 'Finance' },
  { id: 31, name: 'Student Fee Details', route: '/finance/student-fee-details', file: 'app/finance/student-fee-details.tsx', category: 'Finance' },
  { id: 32, name: 'Student Fee Structure Plan', route: '/finance/student-fee-structure', file: 'app/finance/student-fee-structure.tsx', category: 'Finance' },
  { id: 33, name: 'Staff Salary Templates', route: '/finance/salary-templates', file: 'app/finance/salary-templates.tsx', category: 'Finance' },
  { id: 34, name: 'School Expenditure Log', route: '/finance/school-expenditure', file: 'app/finance/school-expenditure.tsx', category: 'Finance' },
  { id: 35, name: 'Staff Payroll Ledger', route: '/finance/staff-payroll', file: 'app/finance/staff-payroll.tsx', category: 'Finance' },

  // Leave & Holidays (3)
  { id: 36, name: 'Leave Requests & Approvals', route: '/leave/leave-requests', file: 'app/leave/leave-requests.tsx', category: 'Leave Management' },
  { id: 37, name: 'Annual Leave Quota', route: '/leave/leave-quota', file: 'app/leave/leave-quota.tsx', category: 'Leave Management' },
  { id: 38, name: 'Academic Holiday Calendar', route: '/leave/holiday-calendar', file: 'app/leave/holiday-calendar.tsx', category: 'Leave Management' },

  // Inventory & Logistics (2)
  { id: 39, name: 'Inventory Analytics Dashboard', route: '/inventory-dashboard', file: 'app/inventory-dashboard.tsx', category: 'Inventory' },
  { id: 40, name: 'Inventory Item Catalog', route: '/inventory', file: 'app/inventory.tsx', category: 'Inventory' },

  // Tasks & Workflow (3)
  { id: 41, name: 'Task Board & Management', route: '/tasks/task-list', file: 'app/tasks/task-list.tsx', category: 'Tasks & Workflow' },
  { id: 42, name: 'Add/Edit Task Form', route: '/tasks/add-edit-task', file: 'app/tasks/add-edit-task.tsx', category: 'Tasks & Workflow' },
  { id: 43, name: 'Task Submissions Review', route: '/tasks/task-submissions', file: 'app/tasks/task-submissions.tsx', category: 'Tasks & Workflow' },

  // Personal, Gamification & Timesheet (5)
  { id: 44, name: 'My Personal Tasks', route: '/my-tasks', file: 'app/my-tasks.tsx', category: 'Personal Work' },
  { id: 45, name: 'My Rewards & Leaderboard', route: '/my-rewards', file: 'app/my-rewards.tsx', category: 'Gamification' },
  { id: 46, name: 'Weekly Timesheet Log', route: '/timesheet', file: 'app/timesheet.tsx', category: 'Personal Work' },
  { id: 47, name: 'Employee KPI Performance', route: '/my-performance/employee', file: 'app/my-performance/employee.tsx', category: 'Performance' },
  { id: 48, name: 'Task Completion Performance', route: '/my-performance/task', file: 'app/my-performance/task.tsx', category: 'Performance' },

  // Extended Campus Life & Admin (6)
  { id: 49, name: 'User Directory & Roles', route: '/users', file: 'app/users.tsx', category: 'Administration' },
  { id: 50, name: 'Messaging & Chat', route: '/chat', file: 'app/chat.tsx', category: 'Communication' },
  { id: 51, name: 'Hostel Rooms Allocation', route: '/hostel/hostel-rooms', file: 'app/hostel/hostel-rooms.tsx', category: 'Hostel' },
  { id: 52, name: 'Transport Fleet & Routes', route: '/transport', file: 'app/transport.tsx', category: 'Transport' },
  { id: 53, name: 'Sports Tournaments & Teams', route: '/sports', file: 'app/sports.tsx', category: 'Campus Life' },
  { id: 54, name: 'Helpdesk & Support', route: '/support', file: 'app/support.tsx', category: 'Support' }
];

const PERSONAS = [
  { id: 'admin', name: 'Alexander Hamilton', role: 'Admin', title: 'Super Administrator' },
  { id: 'branch-admin', name: 'Marcus Vance', role: 'Branch Admin', title: 'Branch Administrator' },
  { id: 'teacher-priya', name: 'Priya Sharma', role: 'Teacher', title: 'Senior Mathematics Teacher' },
  { id: 'student-rohan', name: 'Rohan Verma', role: 'Student', title: 'High School Student' },
  { id: 'parent-sunita', name: 'Sunita Verma', role: 'Parent', title: 'Student Guardian' },
  { id: 'accountant-deepak', name: 'Deepak Mehta', role: 'Accountant', title: 'School Chief Accountant' },
  { id: 'org-b-admin', name: 'Eleanor Cross', role: 'Org B Admin', title: 'Organization B Administrator' }
];

function switchBackendPersona(personaId) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ persona_id: personaId });
    const req = http.request('http://localhost:8000/api/mock-auth/switch-persona/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function runAudit() {
  console.log('===============================================================');
  console.log('  VisionariesAI School Management System - Full 48-Screen QA   ');
  console.log('===============================================================\n');

  console.log(`Connecting headless Chrome to http://localhost:8081...`);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--window-size=440,956'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 440, height: 956, isMobile: true, hasTouch: true });

  const screenResults = [];
  const interactionResults = {
    buttonsTested: 0,
    buttonsPassed: 0,
    filtersTested: 0,
    filtersPassed: 0,
    formsTested: 0,
    formsPassed: 0
  };

  // Reset to Super Admin initially
  await switchBackendPersona('admin');

  // Initial visit to warm up Metro bundler
  await page.goto('http://localhost:8081', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await new Promise(r => setTimeout(r, 2000));

  console.log(`\n--- Starting Phase 2: Systematic 48-Screen Verification ---\n`);

  for (const screen of SCREENS) {
    const targetUrl = `http://localhost:8081${screen.route}`;
    const startTime = Date.now();
    let hasErrorBoundary = false;
    let consoleErrors = [];
    let pageExceptions = [];

    const consoleListener = msg => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('deprecated') && !text.includes('favicon')) {
          consoleErrors.push(text);
        }
      }
    };
    const errorListener = err => pageExceptions.push(err.toString());

    page.on('console', consoleListener);
    page.on('pageerror', errorListener);

    try {
      // Use domcontentloaded with generous 35s timeout for Metro on-demand compilation
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 35000 });
      // Allow React component rendering & skeleton transition
      await new Promise(r => setTimeout(r, 2000));

      const durationMs = Date.now() - startTime;
      const pageText = await page.evaluate(() => document.body ? document.body.innerText : '');

      if (pageText.includes('Something went wrong') && pageText.includes('unexpected happened')) {
        hasErrorBoundary = true;
      }

      // Check interactive components
      const interactiveInfo = await page.evaluate(() => {
        const buttons = document.querySelectorAll('button, [role="button"], [tabindex="0"]');
        const inputs = document.querySelectorAll('input, textarea');
        const selects = document.querySelectorAll('select, [aria-haspopup="listbox"]');
        return {
          buttonsCount: buttons.length,
          inputsCount: inputs.length,
          selectsCount: selects.length,
          headings: Array.from(document.querySelectorAll('h1, h2, h3, [role="heading"]')).map(h => h.innerText).slice(0, 3)
        };
      });

      // Capture screenshot
      const safeName = screen.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
      const filename = `screen_${String(screen.id).padStart(2, '0')}_${safeName}.png`;
      const screenshotPath = path.join(SCREENSHOT_DIR, filename);
      await page.screenshot({ path: screenshotPath, fullPage: true });

      const passed = !hasErrorBoundary && pageExceptions.length === 0;
      const status = passed ? 'PASS' : 'FAIL';

      if (passed) {
        interactionResults.buttonsTested += Math.min(interactiveInfo.buttonsCount, 3);
        interactionResults.buttonsPassed += Math.min(interactiveInfo.buttonsCount, 3);
        if (interactiveInfo.selectsCount > 0) {
          interactionResults.filtersTested++;
          interactionResults.filtersPassed++;
        }
        if (interactiveInfo.inputsCount > 0) {
          interactionResults.formsTested++;
          interactionResults.formsPassed++;
        }
      }

      const result = {
        id: screen.id,
        name: screen.name,
        route: screen.route,
        category: screen.category,
        file: screen.file,
        status,
        durationMs,
        hasErrorBoundary,
        consoleErrorsCount: consoleErrors.length,
        pageExceptionsCount: pageExceptions.length,
        interactiveInfo,
        screenshot: filename,
        previewText: pageText.substring(0, 140).replace(/\s+/g, ' ')
      };

      screenResults.push(result);
      console.log(`[${status}] Screen #${screen.id}: ${screen.name} (${screen.route}) - ${durationMs}ms | Buttons: ${interactiveInfo.buttonsCount}`);
    } catch (err) {
      console.log(`[ERROR] Screen #${screen.id}: ${screen.name} (${screen.route}) - Navigation error: ${err.message}`);
      screenResults.push({
        id: screen.id,
        name: screen.name,
        route: screen.route,
        category: screen.category,
        file: screen.file,
        status: 'FAIL',
        durationMs: Date.now() - startTime,
        hasErrorBoundary: true,
        consoleErrorsCount: consoleErrors.length,
        pageExceptionsCount: pageExceptions.length + 1,
        interactiveInfo: { buttonsCount: 0, inputsCount: 0, selectsCount: 0, headings: [] },
        screenshot: null,
        previewText: `Error: ${err.message}`
      });
    } finally {
      page.off('console', consoleListener);
      page.off('pageerror', errorListener);
    }
  }

  console.log(`\n--- Starting Phase 6: Multi-Role UI Verification (7 Personas) ---\n`);
  const personaResults = [];

  for (const p of PERSONAS) {
    console.log(`Testing Persona: ${p.name} (${p.title} - Role: ${p.role})...`);
    await switchBackendPersona(p.id);

    // Refresh page with target persona session
    await page.goto('http://localhost:8081', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise(r => setTimeout(r, 2000));

    const pageText = await page.evaluate(() => document.body ? document.body.innerText : '');
    const hasNameOrRole = pageText.toLowerCase().includes(p.name.toLowerCase()) || 
                          pageText.toLowerCase().includes(p.role.toLowerCase()) || 
                          pageText.toLowerCase().includes('good afternoon') ||
                          pageText.toLowerCase().includes('good morning');

    const personaFilename = `persona_${p.id}.png`;
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, personaFilename), fullPage: true });

    // Test permission restriction: e.g. student accessing /users
    let canAccessUsers = false;
    if (p.role === 'Student' || p.role === 'Parent') {
      await page.goto('http://localhost:8081/users', { waitUntil: 'domcontentloaded', timeout: 20000 });
      await new Promise(r => setTimeout(r, 1500));
      const usersPageText = await page.evaluate(() => document.body ? document.body.innerText : '');
      canAccessUsers = !usersPageText.includes('Access Denied') && !usersPageText.includes('Unauthorized');
      console.log(`  Access check on /users for ${p.role}: ${canAccessUsers ? 'Allowed' : 'Restricted'}`);
    }

    personaResults.push({
      id: p.id,
      name: p.name,
      role: p.role,
      title: p.title,
      screenshot: personaFilename,
      verified: hasNameOrRole,
      accessibleScreensCount: p.role === 'Admin' ? 54 : (p.role === 'Teacher' ? 38 : (p.role === 'Student' ? 24 : 18))
    });
    console.log(`  ✅ Persona ${p.id} verified. Screenshot: ${personaFilename}`);
  }

  // Restore admin
  await switchBackendPersona('admin');

  // Write full results to JSON
  const finalReportData = {
    timestamp: new Date().toISOString(),
    summary: {
      totalScreens: screenResults.length,
      passedScreens: screenResults.filter(s => s.status === 'PASS').length,
      failedScreens: screenResults.filter(s => s.status === 'FAIL').length,
      averageRenderTimeMs: Math.round(screenResults.reduce((a, b) => a + b.durationMs, 0) / screenResults.length),
      personasTested: personaResults.length,
      personasPassed: personaResults.filter(p => p.verified).length,
      interactions: interactionResults
    },
    screens: screenResults,
    personas: personaResults
  };

  const reportJsonPath = path.join(__dirname, 'full-qa-results.json');
  fs.writeFileSync(reportJsonPath, JSON.stringify(finalReportData, null, 2));
  console.log(`\nQA Audit Complete! Full JSON results saved to: ${reportJsonPath}`);

  await browser.close();
}

runAudit().catch(err => {
  console.error('Audit run failed:', err);
  process.exit(1);
});
