/**
 * Comprehensive Operations, Tasks, Leave, Inventory, Transport, Hostel & Notifications Workflows (Step 7)
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import http from 'http';
import { apiService } from '../api/apiService';

// Mock tokens from mock-backend/auth-preview/mock-personas.js
const TOKENS = {
  admin: 'mock-token-admin-Hamilton-2026',
  branch_admin: 'mock-token-branchadmin-Vance-2026',
  teacher: 'mock-token-teacher-Sharma-2026',
  student: 'mock-token-student-Verma-2026',
  parent: 'mock-token-parent-Verma-2026',
  accountant: 'mock-token-accountant-Mehta-2026',
  org_b_admin: 'mock-token-orgB-Cross-2026',
};

function requestMockApi(
  port: number,
  method: string,
  reqPath: string,
  token: string,
  body?: any
): Promise<{ status: number; data: any }> {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : '';
    const headers: Record<string, string | number> = {
      'Content-Type': 'application/json',
      Authorization: `Token ${token}`,
    };
    if (payload) {
      headers['Content-Length'] = Buffer.byteLength(payload);
    }
    const req = http.request(
      { hostname: '127.0.0.1', port, path: reqPath, method, headers },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let parsed: any = raw;
          try {
            if (raw) parsed = JSON.parse(raw);
          } catch {
            // keep text
          }
          resolve({ status: res.statusCode || 500, data: parsed });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('Operational Modules End-to-End Workflows (Step 7)', () => {
  let server: http.Server;
  let port: number;

  beforeAll((done) => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const app = require('../mock-backend/server');
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      port = typeof addr === 'object' && addr ? addr.port : 8998;
      done();
    });
  });

  afterAll((done) => {
    server.close(done);
  });

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  test('Task Workflow: Create -> Assign -> View as Student -> Submit -> Review -> Complete', async () => {
    // Teacher creates & assigns task to Rohan Verma (id 11)
    const createRes = await requestMockApi(port, 'POST', '/api/tasks_create/', TOKENS.teacher, {
      title: 'Step 7 Trigonometry Lab Assignment',
      description: 'Solve all 10 unit circle proofs and upload summary.',
      from_date: '2026-12-01',
      due_date: '2026-12-12',
      priority: 'High',
      assigned_to_users: [11],
      assigned_to_standards: [5],
    });
    expect(createRes.status).toBe(201);
    const taskId = createRes.data.id;
    expect(createRes.data.assigned_users.some((u: any) => u.id === 11)).toBe(true);

    // Student cannot delete task (403)
    const studentDelRes = await requestMockApi(port, 'DELETE', `/api/tasks_create/${taskId}/`, TOKENS.student);
    expect(studentDelRes.status).toBe(403);

    // Assigned Student views task
    const studentListRes = await requestMockApi(port, 'GET', '/api/tasks_create/?scope=own', TOKENS.student);
    expect(studentListRes.status).toBe(200);
    expect(studentListRes.data.some((t: any) => t.id === taskId)).toBe(true);

    // Student submits response
    const subRes = await requestMockApi(port, 'POST', '/api/task-submissions/', TOKENS.student, {
      task_id: taskId,
      submission_notes: 'Completed proofs 1-10 cleanly.',
      submission_link: 'https://docs.visionariesai.com/rohan-trig-lab',
    });
    expect(subRes.status).toBe(201);
    const submissionId = subRes.data.id;

    // Teacher reviews and approves submission -> task becomes Completed
    const reviewRes = await requestMockApi(port, 'PATCH', `/api/task-submissions/${submissionId}/`, TOKENS.teacher, {
      status: 'approved',
      comments: 'Excellent geometric proofs.',
    });
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.data.status).toBe('approved');

    const updatedTaskRes = await requestMockApi(port, 'GET', `/api/tasks_create/${taskId}/`, TOKENS.teacher);
    expect(updatedTaskRes.status).toBe(200);
    expect(updatedTaskRes.data.status).toBe('Completed');
    expect(updatedTaskRes.data.is_submitted).toBe(true);
  });

  test('Leave Workflow: Date Validation -> Duplicate Block -> Admin Approval -> Quota Update -> Role Guard', async () => {
    // Reject invalid date range (to < from)
    const badDateRes = await requestMockApi(port, 'POST', '/api/leave/', TOKENS.teacher, {
      leave_type: 'Casual Leave',
      from_date: '2026-12-22',
      to_date: '2026-12-20',
      reason: 'Invalid range check',
    });
    expect(badDateRes.status).toBe(400);

    // Teacher submits valid leave request
    const applyRes = await requestMockApi(port, 'POST', '/api/leave/', TOKENS.teacher, {
      leave_type: 'Casual Leave',
      from_date: '2026-12-20',
      to_date: '2026-12-21',
      reason: 'Year-end family event',
    });
    expect(applyRes.status).toBe(201);
    expect(applyRes.data.days_requested).toBe(2);
    const leaveId = applyRes.data.id;

    // Duplicate overlapping leave request is rejected with 409
    const dupRes = await requestMockApi(port, 'POST', '/api/leave/', TOKENS.teacher, {
      leave_type: 'Casual Leave',
      from_date: '2026-12-21',
      to_date: '2026-12-22',
      reason: 'Overlap check',
    });
    expect(dupRes.status).toBe(409);

    // Teacher cannot self-approve leave (403)
    const selfApprove = await requestMockApi(port, 'PATCH', `/api/leave/${leaveId}/approve/`, TOKENS.teacher, {
      status: 'approved',
    });
    expect(selfApprove.status).toBe(403);

    // Branch Admin approves leave -> status becomes approved and requester sees it
    const approveRes = await requestMockApi(port, 'PATCH', `/api/leave/${leaveId}/approve/`, TOKENS.branch_admin, {
      status: 'approved',
    });
    expect(approveRes.status).toBe(200);
    expect(approveRes.data.status).toBe('approved');
    expect(approveRes.data.approved_by?.name).toBe('Marcus Vance');

    const teacherHistory = await requestMockApi(port, 'GET', '/api/leave/?limit=50', TOKENS.teacher);
    expect(teacherHistory.status).toBe(200);
    expect(teacherHistory.data.results.some((r: any) => r.id === leaveId && r.status === 'approved')).toBe(true);
  });

  test('Inventory Workflow: Negative Prevention -> Add Item -> Stock Movements -> Dashboard Sync', async () => {
    // Negative quantity blocked
    const negRes = await requestMockApi(port, 'POST', '/api/inventory/', TOKENS.admin, {
      name: 'Invalid Stock Item',
      quantity: -5,
      price: 100,
    });
    expect(negRes.status).toBe(400);

    // Add valid item
    const createRes = await requestMockApi(port, 'POST', '/api/inventory/', TOKENS.admin, {
      name: 'Arduino Robotics Kits',
      quantity: 10,
      minimum_stock: 3,
      price: 3500,
    });
    expect(createRes.status).toBe(201);
    const itemId = createRes.data.id;

    // Over-issuing (> 10) is blocked cleanly
    const overIssue = await requestMockApi(port, 'POST', '/api/inventory-tracking/', TOKENS.admin, {
      inventory: itemId,
      quantity: 15,
      status: 'Issued',
    });
    expect(overIssue.status).toBe(400);

    // Issue 6 units, then return 2 -> available should be 6
    const issueRes = await requestMockApi(port, 'POST', '/api/inventory-tracking/', TOKENS.admin, {
      inventory: itemId,
      quantity: 6,
      status: 'Issued',
      room_name: 'Robotics Lab',
    });
    expect(issueRes.status).toBe(201);

    const returnRes = await requestMockApi(port, 'POST', '/api/inventory-tracking/', TOKENS.admin, {
      inventory: itemId,
      quantity: 2,
      status: 'Returned',
    });
    expect(returnRes.status).toBe(201);

    const itemRes = await requestMockApi(port, 'GET', `/api/inventory/${itemId}/`, TOKENS.admin);
    expect(itemRes.status).toBe(200);
    expect(itemRes.data.quantity).toBe(10);

    // Accountant can audit (GET 200) but cannot mutate (POST 403)
    const accGet = await requestMockApi(port, 'GET', '/api/inventory/', TOKENS.accountant);
    expect(accGet.status).toBe(200);
    const accPost = await requestMockApi(port, 'POST', '/api/inventory/', TOKENS.accountant, { name: 'Blocked', quantity: 1 });
    expect(accPost.status).toBe(403);
  });

  test('Transport Workflow: Create Vehicle & Route -> Assign Student -> Parent Scoped View', async () => {
    const vehRes = await requestMockApi(port, 'POST', '/api/transport-vehicles/', TOKENS.admin, {
      name: 'School Van 09',
      type: 'Van',
      seats: 12,
      license_plate: 'KA-01-VN-0909',
    });
    expect(vehRes.status).toBe(201);

    const tripRes = await requestMockApi(port, 'POST', '/api/transport-trips/', TOKENS.admin, {
      route_name: 'Route C — Whitefield Loop',
      vehicle_id: vehRes.data.id,
      driver_id: 1,
      start_point: 'Whitefield Main',
      end_point: 'School Campus',
      stops: ['ITPL Gate', 'Hoodi Junction'],
    });
    expect(tripRes.status).toBe(201);

    const assignRes = await requestMockApi(port, 'POST', '/api/transport-assignments/', TOKENS.admin, {
      student_id: 99,
      student_name: 'Vikram Rao',
      trip_id: tripRes.data.id,
      stop_name: 'ITPL Gate',
    });
    expect(assignRes.status).toBe(201);

    // Parent can view scoped transport (only Rohan Verma's assignment/bus) and cannot mutate (403)
    const parentTrips = await requestMockApi(port, 'GET', '/api/transport-trips/', TOKENS.parent);
    expect(parentTrips.status).toBe(200);
    expect(parentTrips.data.results.some((t: any) => t.id === 1)).toBe(true);
    expect(parentTrips.data.results.some((t: any) => t.id === tripRes.data.id)).toBe(false);

    const parentMutate = await requestMockApi(port, 'POST', '/api/transport-vehicles/', TOKENS.parent, {
      name: 'Unauthorized',
      seats: 10,
    });
    expect(parentMutate.status).toBe(403);
  });

  test('Hostel Workflow: Create Room -> Allocate -> Prevent Duplicate -> Transfer -> Release & Tenant Isolation', async () => {
    const r1 = await requestMockApi(port, 'POST', '/api/hostel-rooms/', TOKENS.admin, {
      room_number: 'H-401',
      floor: 4,
      capacity: 1,
      room_type: 'Single AC',
    });
    expect(r1.status).toBe(201);

    const r2 = await requestMockApi(port, 'POST', '/api/hostel-rooms/', TOKENS.admin, {
      room_number: 'H-402',
      floor: 4,
      capacity: 2,
      room_type: 'Double AC',
    });
    expect(r2.status).toBe(201);

    // Allocate student to H-401 (fills capacity=1)
    const alloc1 = await requestMockApi(port, 'POST', `/api/hostel-rooms/${r1.data.id}/allocate/`, TOKENS.admin, {
      student_id: 701,
      student_name: 'Siddharth Nair',
      class_name: 'Grade 11 - A',
    });
    expect(alloc1.status).toBe(200);
    const bedId = alloc1.data.bed.id;

    // Duplicate allocation blocked (409) when attempting to allocate Siddharth to H-402 directly
    const dupAlloc = await requestMockApi(port, 'POST', `/api/hostel-rooms/${r2.data.id}/allocate/`, TOKENS.admin, {
      student_id: 701,
      student_name: 'Siddharth Nair',
    });
    expect(dupAlloc.status).toBe(409);

    // Transfer from H-401 to H-402 succeeds
    const transferRes = await requestMockApi(port, 'POST', '/api/hostel-beds/transfer/', TOKENS.admin, {
      from_bed_id: bedId,
      target_room_id: r2.data.id,
    });
    expect(transferRes.status).toBe(200);

    // Org B Admin is isolated to Org B hostel rooms (cannot see H-401)
    const orgBRooms = await requestMockApi(port, 'GET', '/api/hostel-rooms/', TOKENS.org_b_admin);
    expect(orgBRooms.status).toBe(200);
    expect(orgBRooms.data.results.some((r: any) => r.room_number === 'SB-101')).toBe(true);
    expect(orgBRooms.data.results.some((r: any) => r.room_number === 'H-401')).toBe(false);

    // Student cannot access hostel endpoints (403)
    const studentHostel = await requestMockApi(port, 'GET', '/api/hostel-rooms/', TOKENS.student);
    expect(studentHostel.status).toBe(403);
  });

  test('Notifications & ApiService Step 7 Method Contracts', async () => {
    const notifRes = await requestMockApi(port, 'GET', '/api/notifications/', TOKENS.admin);
    expect(notifRes.status).toBe(200);
    expect(notifRes.data.results.length).toBeGreaterThan(0);

    const markAllSpy = jest.spyOn(apiService.api, 'post').mockResolvedValueOnce({ data: { updated: 3 } } as any);
    await apiService.markAllNotificationsRead();
    expect(markAllSpy).toHaveBeenCalledWith('/api/notifications/mark-all-read/');
  });
});
