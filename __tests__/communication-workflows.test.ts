/**
 * Comprehensive Communications, Announcements, Events, Notifications & Campus Life Workflows (Step 8)
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import http from 'http';
import { apiService } from '../api/apiService';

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
    const payload = body !== undefined ? JSON.stringify(body) : '';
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
        res.on('data', (chunk) => {
          raw += chunk;
        });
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

describe('Communications, Notifications & Campus Life End-to-End Workflows (Step 8)', () => {
  let server: http.Server;
  let port: number;

  beforeAll((done) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const app = require('../mock-backend/server');
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      port = typeof addr === 'object' && addr ? addr.port : 8998;
      done();
    });
  });

  afterAll((done) => {
    if (server) {
      server.close(done);
    } else {
      done();
    }
  });

  test('1. Chat Messaging, Parent-Teacher Threads, Group Channels & Access Bounds', async () => {
    // Parent gets contacts including Priya Sharma (12), child Rohan (11), and Parent-Teacher Group (101) — NOT Staff Room (102) or Aarav (13)
    const partnersRes = await requestMockApi(port, 'GET', '/api/chat/chat_with/', TOKENS.parent);
    expect(partnersRes.status).toBe(200);
    const partnerIds = partnersRes.data.map((p: any) => p.id);
    expect(partnerIds).toContain(12);
    expect(partnerIds).toContain(11);
    expect(partnerIds).toContain(101);
    expect(partnerIds).not.toContain(102);
    expect(partnerIds).not.toContain(13);

    // Parent sends direct message to Teacher (12) -> 201 & persists
    const sendRes = await requestMockApi(port, 'POST', '/api/chat/', TOKENS.parent, {
      receiver: 12,
      message: 'Please share Rohan’s winter project rubric.',
    });
    expect(sendRes.status).toBe(201);
    expect(sendRes.data.sender).toBe(14);
    expect(sendRes.data.receiver).toBe(12);

    // Teacher fetches thread with Parent (14) and sees persisted message
    const teacherConvo = await requestMockApi(port, 'GET', '/api/chat/?partner_id=14&ordering=timestamp', TOKENS.teacher);
    expect(teacherConvo.status).toBe(200);
    expect(teacherConvo.data.results.some((m: any) => m.message.includes('winter project rubric'))).toBe(true);

    // Empty message -> 400; Unknown partner -> 404
    const emptyRes = await requestMockApi(port, 'POST', '/api/chat/', TOKENS.parent, { receiver: 12, message: '   ' });
    expect(emptyRes.status).toBe(400);
    const unknownRes = await requestMockApi(port, 'POST', '/api/chat/', TOKENS.parent, { receiver: 9999, message: 'Hi' });
    expect(unknownRes.status).toBe(404);

    // Parent posts to Parent-Teacher group (101) -> 201
    const groupRes = await requestMockApi(port, 'POST', '/api/chat/', TOKENS.parent, {
      receiver: 101,
      message: 'Looking forward to Friday PT conference.',
    });
    expect(groupRes.status).toBe(201);
    expect(groupRes.data.is_group).toBe(true);

    // Boundary checks: Parent blocked from unrelated Student (13) -> 403
    const unrelatedStudentRes = await requestMockApi(port, 'GET', '/api/chat/?partner_id=13', TOKENS.parent);
    expect(unrelatedStudentRes.status).toBe(403);

    // Boundary checks: Student blocked from Academic Staff Room (102) -> 403
    const staffGroupRead = await requestMockApi(port, 'GET', '/api/chat/?partner_id=102', TOKENS.student);
    expect(staffGroupRead.status).toBe(403);
    const staffGroupPost = await requestMockApi(port, 'POST', '/api/chat/', TOKENS.student, {
      receiver: 102,
      message: 'Student trying to enter staff room',
    });
    expect(staffGroupPost.status).toBe(403);

    // Teacher marks Parent (14) chat as read
    const readRes = await requestMockApi(port, 'POST', '/api/chat/mark_as_read/', TOKENS.teacher, { partner_id: 14 });
    expect(readRes.status).toBe(200);
  });

  test('2. Announcements Audience Targeting, Expiry Filtering & Role Permissions', async () => {
    // Student sees general & student notices, NOT staff-only, NOT expired, NOT unpublished draft
    const studentNotices = await requestMockApi(port, 'GET', '/api/announcements/', TOKENS.student);
    expect(studentNotices.status).toBe(200);
    const studentTitles = studentNotices.data.results.map((n: any) => n.title);
    expect(studentTitles).toContain('Winter Break Schedule & Campus Timings');
    expect(studentTitles).toContain('Science Fair Project Submission Guidelines');
    expect(studentTitles).not.toContain('Exam Invigilation Duty Roster Released'); // staff-only
    expect(studentTitles).not.toContain('Term 2 Tuition Fee Due Date Reminder'); // parent-only
    expect(studentTitles).not.toContain('Archived Independence Day Circular (Expired)');
    expect(studentTitles).not.toContain('Draft Policy Update (Unpublished)');

    // Parent cannot inspect staff-only announcement directly (id 2) -> 403
    const staffNoticeDirect = await requestMockApi(port, 'GET', '/api/announcements/2/', TOKENS.parent);
    expect(staffNoticeDirect.status).toBe(403);

    // Student & Parent cannot publish/delete announcements -> 403
    const studentCreate = await requestMockApi(port, 'POST', '/api/announcements/', TOKENS.student, {
      title: 'Unauthorized Notice',
      message: 'Should fail',
    });
    expect(studentCreate.status).toBe(403);

    // Validation: Admin empty title/message -> 400
    const badNotice = await requestMockApi(port, 'POST', '/api/announcements/', TOKENS.admin, {
      title: '',
      message: '',
    });
    expect(badNotice.status).toBe(400);

    // Teacher creates parent notice -> 201, triggers notification, visible to parent & mark-read works
    const createdNotice = await requestMockApi(port, 'POST', '/api/announcements/', TOKENS.teacher, {
      title: 'Lab Safety Consent Form',
      message: 'Parents please sign Grade 10 chemistry lab consent.',
      audience: 'parents',
      priority: 'high',
    });
    expect(createdNotice.status).toBe(201);

    const parentList = await requestMockApi(port, 'GET', '/api/announcements/', TOKENS.parent);
    expect(parentList.data.results.some((n: any) => n.id === createdNotice.data.id)).toBe(true);

    const markNoticeRead = await requestMockApi(
      port,
      'POST',
      `/api/announcements/${createdNotice.data.id}/mark-read/`,
      TOKENS.parent
    );
    expect(markNoticeRead.status).toBe(200);
    expect(markNoticeRead.data.is_read).toBe(true);
  });

  test('3. Events Calendar Filtering, Validation, Edit/Delete & Persisted RSVP', async () => {
    const upcomingRes = await requestMockApi(port, 'GET', '/api/events/?status=upcoming', TOKENS.student);
    expect(upcomingRes.status).toBe(200);
    expect(upcomingRes.data.results.length).toBeGreaterThan(0);
    expect(upcomingRes.data.results[0].title).toBeDefined();

    const pastRes = await requestMockApi(port, 'GET', '/api/events/?status=past', TOKENS.student);
    expect(pastRes.status).toBe(200);
    expect(pastRes.data.results.some((e: any) => e.title.includes('Orientation'))).toBe(true);

    // Invalid date range (end_date < start_date) -> 400
    const badEvent = await requestMockApi(port, 'POST', '/api/events/', TOKENS.admin, {
      title: 'Invalid Date Range Event',
      start_date: '2026-12-20T10:00:00Z',
      end_date: '2026-12-18T10:00:00Z',
    });
    expect(badEvent.status).toBe(400);

    // Student blocked from creating event -> 403
    const studentCreateEvent = await requestMockApi(port, 'POST', '/api/events/', TOKENS.student, {
      title: 'Student Party',
      start_date: '2026-12-25T10:00:00Z',
      end_date: '2026-12-25T12:00:00Z',
    });
    expect(studentCreateEvent.status).toBe(403);

    // Admin creates event -> 201, edits -> 200, Student RSVPs -> toggles cleanly, Admin deletes -> 204
    const createEvent = await requestMockApi(port, 'POST', '/api/events/', TOKENS.admin, {
      title: 'Annual Robotics Finals',
      start_date: '2027-01-20T09:00:00Z',
      end_date: '2027-01-20T17:00:00Z',
      location: 'Innovation Lab',
      event_type: 'Academic',
    });
    expect(createEvent.status).toBe(201);

    const editEvent = await requestMockApi(port, 'PUT', `/api/events/${createEvent.data.id}/`, TOKENS.admin, {
      location: 'Main Stadium',
    });
    expect(editEvent.status).toBe(200);
    expect(editEvent.data.location).toBe('Main Stadium');

    const rsvpOn = await requestMockApi(port, 'POST', `/api/events/${createEvent.data.id}/rsvp/`, TOKENS.student);
    expect(rsvpOn.status).toBe(200);
    expect(rsvpOn.data.is_rsvped).toBe(true);

    const rsvpOff = await requestMockApi(port, 'POST', `/api/events/${createEvent.data.id}/rsvp/`, TOKENS.student);
    expect(rsvpOff.status).toBe(200);
    expect(rsvpOff.data.is_rsvped).toBe(false);

    const deleteEvent = await requestMockApi(port, 'DELETE', `/api/events/${createEvent.data.id}/`, TOKENS.admin);
    expect(deleteEvent.status).toBe(204);
  });

  test('4. Notifications Unread Count, Read State & Per-User Category Preferences', async () => {
    const notifRes = await requestMockApi(port, 'GET', '/api/notifications/?unread_only=true', TOKENS.admin);
    expect(notifRes.status).toBe(200);
    expect(typeof notifRes.data.unread_count).toBe('number');
    expect(notifRes.data.results.length).toBeGreaterThan(0);

    // Notification preferences persistence per persona
    const prefsGet = await requestMockApi(port, 'GET', '/api/notifications/preferences/', TOKENS.parent);
    expect(prefsGet.status).toBe(200);
    expect(prefsGet.data.devicePushSupported).toBe(false);

    const prefsPut = await requestMockApi(port, 'PUT', '/api/notifications/preferences/', TOKENS.parent, {
      phoneNotifications: true,
      categories: { Announcement: false, Fee: true },
    });
    expect(prefsPut.status).toBe(200);
    expect(prefsPut.data.phoneNotifications).toBe(true);
    expect(prefsPut.data.categories.Announcement).toBe(false);

    const prefsVerify = await requestMockApi(port, 'GET', '/api/notifications/preferences/', TOKENS.parent);
    expect(prefsVerify.data.phoneNotifications).toBe(true);
    expect(prefsVerify.data.categories.Announcement).toBe(false);
  });

  test('5. Support Tickets & Campus Life Interactive Persistence', async () => {
    // Support query creation by student + status update by admin
    const ticketRes = await requestMockApi(port, 'POST', '/api/support-queries/', TOKENS.student, {
      subject: 'ID Card Photo Update',
      description: 'Need updated ID card reprint for bus pass.',
      priority: 'Medium',
      comment: 'Operation',
    });
    expect(ticketRes.status).toBe(201);

    const resolveTicket = await requestMockApi(port, 'PATCH', `/api/support-queries/${ticketRes.data.id}/`, TOKENS.admin, {
      status: 'resolved',
    });
    expect(resolveTicket.status).toBe(200);
    expect(resolveTicket.data.status).toBe('resolved');

    // FoodCourt: menu, order placement, staff order status update, student blocked from menu creation
    const fcCreate = await requestMockApi(port, 'POST', '/api/foodcourt/orders/', TOKENS.student, {
      items: [{ id: 1, name: 'Masala Dosa', price: 60, quantity: 2 }],
      total: 120,
    });
    expect(fcCreate.status).toBe(201);
    const fcReady = await requestMockApi(port, 'PATCH', `/api/foodcourt/orders/${fcCreate.data.id}/`, TOKENS.admin, {
      status: 'Ready',
    });
    expect(fcReady.status).toBe(200);
    expect(fcReady.data.status).toBe('Ready');

    const studentMenuAttempt = await requestMockApi(port, 'POST', '/api/foodcourt/menu/', TOKENS.student, {
      name: 'Unauthorized Snack',
      price: 50,
    });
    expect(studentMenuAttempt.status).toBe(403);

    // Sports: student joins team, blocked from creating team; teacher creates team
    const joinTeam = await requestMockApi(port, 'POST', '/api/sports/teams/1/join/', TOKENS.student);
    expect(joinTeam.status).toBe(200);
    expect(typeof joinTeam.data.is_member).toBe('boolean');

    const studentCreateTeam = await requestMockApi(port, 'POST', '/api/sports/teams/', TOKENS.student, { name: 'Rogue Club' });
    expect(studentCreateTeam.status).toBe(403);

    // Library borrow/return + duplicate borrow validation
    const borrowOk = await requestMockApi(port, 'POST', '/api/library/resources/1/borrow/', TOKENS.student);
    expect(borrowOk.status).toBe(200);
    expect(borrowOk.data.borrowed_by_me).toBe(true);
    const borrowDup = await requestMockApi(port, 'POST', '/api/library/resources/1/borrow/', TOKENS.student);
    expect(borrowDup.status).toBe(400);
    const returnOk = await requestMockApi(port, 'POST', '/api/library/resources/1/return/', TOKENS.student);
    expect(returnOk.status).toBe(200);
    expect(returnOk.data.borrowed_by_me).toBe(false);

    // E-Course enrollment & progress persistence
    const enrollOk = await requestMockApi(port, 'POST', '/api/library/ecourses/2/enroll/', TOKENS.student);
    expect(enrollOk.status).toBe(200);
    expect(enrollOk.data.is_enrolled).toBe(true);
    const progressOk = await requestMockApi(port, 'PATCH', '/api/library/ecourses/2/progress/', TOKENS.student, { progress: 75 });
    expect(progressOk.status).toBe(200);
    expect(progressOk.data.progress_percent).toBe(75);

    // Rewards redemption & Explore search
    const redeemOk = await requestMockApi(port, 'POST', '/api/rewards/redeem/', TOKENS.student, {
      title: 'Priority Library Book Hold',
      cost: 150,
    });
    expect(redeemOk.status).toBe(200);
    expect(redeemOk.data.history[0].title).toContain('Priority Library Book Hold');

    const searchRes = await requestMockApi(port, 'GET', '/api/search/?q=science', TOKENS.student);
    expect(searchRes.status).toBe(200);
    expect(searchRes.data.searchResults.length).toBeGreaterThan(0);
  });

  test('6. Multi-Tenant Organization B Isolation Across Communication & Campus Life', async () => {
    // Org B contacts contain only Org 2 members (17, 201), never Org 1 partners (12, 101)
    const orgBPartners = await requestMockApi(port, 'GET', '/api/chat/chat_with/', TOKENS.org_b_admin);
    expect(orgBPartners.status).toBe(200);
    const orgBIds = orgBPartners.data.map((p: any) => p.id);
    expect(orgBIds).toContain(17);
    expect(orgBIds).toContain(201);
    expect(orgBIds).not.toContain(12);
    expect(orgBIds).not.toContain(101);

    // Org B blocked from messaging Org 1 teacher (12) -> 403
    const crossChat = await requestMockApi(port, 'POST', '/api/chat/', TOKENS.org_b_admin, {
      receiver: 12,
      message: 'Cross tenant probe',
    });
    expect(crossChat.status).toBe(403);

    // Org B sees only Org 2 events & notices
    const orgBEvents = await requestMockApi(port, 'GET', '/api/events/', TOKENS.org_b_admin);
    expect(orgBEvents.status).toBe(200);
    expect(orgBEvents.data.results.every((e: any) => e.organisation === 2)).toBe(true);

    const orgBNotices = await requestMockApi(port, 'GET', '/api/announcements/', TOKENS.org_b_admin);
    expect(orgBNotices.status).toBe(200);
    expect(orgBNotices.data.results.every((n: any) => n.organisation === 2)).toBe(true);

    // Cross-org direct access blocked -> 403
    const crossEvent = await requestMockApi(port, 'GET', '/api/events/1/', TOKENS.org_b_admin);
    expect(crossEvent.status).toBe(403);
    const crossNotice = await requestMockApi(port, 'GET', '/api/announcements/1/', TOKENS.org_b_admin);
    expect(crossNotice.status).toBe(403);
    const crossTeam = await requestMockApi(port, 'POST', '/api/sports/teams/1/join/', TOKENS.org_b_admin);
    expect(crossTeam.status).toBe(403);

    // Org B rewards isolated from Org 1 leaderboard
    const orgBRewards = await requestMockApi(port, 'GET', '/api/rewards/', TOKENS.org_b_admin);
    expect(orgBRewards.status).toBe(200);
    expect(orgBRewards.data.leaderboard.some((l: any) => l.name === 'Rohan Verma')).toBe(false);
  });

  test('7. ApiService Step 8 Client Methods Match Backend Endpoints', () => {
    const requiredMethods = [
      'markAnnouncementRead',
      'rsvpEvent',
      'getNotificationPreferences',
      'updateNotificationPreferences',
      'getFoodCourtMenu',
      'addFoodCourtMenuItem',
      'getFoodCourtOrders',
      'createFoodCourtOrder',
      'updateFoodCourtOrder',
      'getSportsTeams',
      'createSportsTeam',
      'joinSportsTeam',
      'getSportsMatches',
      'createSportsMatch',
      'updateSportsMatch',
      'getSportsRecommendations',
      'getLibraryResources',
      'borrowLibraryResource',
      'returnLibraryResource',
      'getECourses',
      'enrollECourse',
      'updateECourseProgress',
      'getRewards',
      'redeemReward',
      'getExploreTrending',
      'searchExplore',
    ];
    for (const method of requiredMethods) {
      expect(typeof (apiService as any)[method]).toBe('function');
    }
  });
});
