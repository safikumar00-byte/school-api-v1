/**
 * Leave Management & Holiday Calendar Controller
 */
const {
  mockLeaveRequests,
  mockLeaveQuotas,
  mockHolidays,
} = require('../data/leave.data');
const { formatPaginatedResponse, applyScopeFilter } = require('../utils/response');
const { pushNotification } = require('./events.controller');

let leaveRequests = [...mockLeaveRequests];
let leaveQuotas = [...mockLeaveQuotas];
let holidays = [...mockHolidays];

function computeInclusiveDays(fromStr, toStr) {
  const from = new Date(fromStr);
  const to = new Date(toStr);
  if (isNaN(from.getTime()) || isNaN(to.getTime())) return null;
  if (to.getTime() < from.getTime()) return -1;
  return Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

function syncLeaveQuota(employeeId, employeeName, employeeEmail, leaveTypeName, deltaPending, deltaUsed, branch, organisation) {
  const normalizedType = String(leaveTypeName || 'Casual Leave').toLowerCase();
  let quota = leaveQuotas.find(
    (q) =>
      q.employee?.id === employeeId &&
      String(q.leave_type?.name || '').toLowerCase().includes(normalizedType.split(' ')[0])
  );
  if (!quota) {
    quota = {
      id: leaveQuotas.reduce((max, q) => Math.max(max, q.id || 0), 0) + 1,
      employee: {
        id: employeeId,
        name: employeeName,
        email: employeeEmail,
        department: { id: 1, name: 'General Staff' },
      },
      leave_type: {
        id: 1,
        name: leaveTypeName || 'Casual Leave',
        max_days_per_year: 12,
      },
      year: new Date().getFullYear(),
      total_allocated: 12,
      used_days: 0,
      remaining_days: 12,
      pending_days: 0,
      last_updated: new Date().toISOString(),
      branch: branch || 1,
      organisation: organisation || 1,
    };
    leaveQuotas.push(quota);
  }
  quota.pending_days = Math.max(0, (quota.pending_days || 0) + deltaPending);
  quota.used_days = Math.max(0, (quota.used_days || 0) + deltaUsed);
  quota.remaining_days = Math.max(0, (quota.total_allocated || 0) - quota.used_days);
  quota.last_updated = new Date().toISOString();
}

// Leave Requests
function getLeaveRequests(req, res) {
  let filtered = applyScopeFilter(req, leaveRequests);
  const role = (req.user?.role || '').toLowerCase();

  // Teachers and Accountants view their own leave history (admins see branch/org scope)
  if ((role !== 'admin' && !req.user?.is_superuser) || req.query.scope === 'own') {
    filtered = filtered.filter(
      (r) => r.employee?.id === req.user?.id || r.user?.id === req.user?.id || r.user?.email === req.user?.email
    );
  }

  if (req.query.employee) {
    const empId = parseInt(req.query.employee, 10);
    filtered = filtered.filter((r) => r.employee?.id === empId || r.user?.id === empId);
  }
  if (req.query.status && req.query.status !== 'all') {
    const statusQ = String(req.query.status).toLowerCase();
    filtered = filtered.filter((r) => (r.status || '').toLowerCase() === statusQ);
  }
  if (req.query.leave_type) {
    const ltQ = String(req.query.leave_type).toLowerCase();
    filtered = filtered.filter((r) => String(r.leave_type || '').toLowerCase() === ltQ);
  }

  return res.json(formatPaginatedResponse(req, filtered));
}

function createLeaveRequest(req, res) {
  const fromDate = req.body.from_date || new Date().toISOString().split('T')[0];
  const toDate = req.body.to_date || fromDate;
  const days = computeInclusiveDays(fromDate, toDate);

  if (days === null || days < 1) {
    return res.status(400).json({ detail: 'Invalid leave date range. End date must be on or after start date.' });
  }
  const reason = (req.body.reason || req.body.title || req.body.name || '').trim();
  if (!reason) {
    return res.status(400).json({ detail: 'Leave reason is required.' });
  }

  const empId = parseInt(req.body.employee_id, 10) || req.user?.id || 2;
  const empName = req.body.first_name || req.user?.name || 'Sarah Johnson';
  const empEmail = req.body.email || req.user?.email || 'sarah.j@visionariesai.com';
  const leaveType = req.body.leave_type || 'Casual Leave';
  const branch = parseInt(req.body.branch, 10) || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || (branch === 3 ? 2 : 1);

  // Prevent overlapping duplicate requests (pending or approved)
  const fromTs = new Date(fromDate).getTime();
  const toTs = new Date(toDate).getTime();
  const duplicate = leaveRequests.find(
    (r) =>
      (r.employee?.id === empId || r.user?.email === empEmail) &&
      ['pending', 'approved'].includes((r.status || '').toLowerCase()) &&
      !(toTs < new Date(r.from_date).getTime() || fromTs > new Date(r.to_date).getTime())
  );
  if (duplicate) {
    return res.status(409).json({
      detail: `Overlapping leave request already exists for ${duplicate.from_date} to ${duplicate.to_date} (${duplicate.status}).`,
    });
  }

  const maxId = leaveRequests.reduce((max, r) => Math.max(max, r.id || 0), 0);
  const newItem = {
    id: maxId + 1,
    employee: {
      id: empId,
      first_name: empName.split(' ')[0],
      last_name: empName.split(' ').slice(1).join(' '),
      email: empEmail,
      department: { id: 1, name: req.body.department || 'Academic Faculty' },
    },
    user: {
      id: empId,
      first_name: empName,
      email: empEmail,
    },
    leave_type: leaveType,
    created: new Date().toISOString(),
    applied_date: new Date().toISOString().split('T')[0],
    from_date: fromDate,
    to_date: toDate,
    days_requested: days,
    reason,
    status: 'pending',
    branch,
    academic_year: parseInt(req.body.academic_year, 10) || 1,
    organisation,
  };
  leaveRequests.unshift(newItem);

  syncLeaveQuota(empId, empName, empEmail, leaveType, days, 0, branch, organisation);

  pushNotification({
    title: `New Leave Request: ${empName}`,
    message: `${leaveType} (${days} day${days > 1 ? 's' : ''}) from ${fromDate} to ${toDate}.`,
    notification_type: 'Leave',
    notification_sub_type: 'Request',
    link: '/leave/leave-requests',
    branch,
    organisation,
  });

  return res.status(201).json(newItem);
}

function updateLeaveRequest(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = leaveRequests.findIndex((r) => r.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  leaveRequests[index] = { ...leaveRequests[index], ...req.body };
  return res.json(leaveRequests[index]);
}

function deleteLeaveRequest(req, res) {
  const id = parseInt(req.params.id, 10);
  leaveRequests = leaveRequests.filter((r) => r.id !== id);
  return res.status(204).send();
}

function approveLeaveRequest(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = leaveRequests.findIndex((r) => r.id === id);
  if (index === -1) {
    return res.status(404).json({ detail: 'Leave request not found.' });
  }

  const current = leaveRequests[index];
  const prevStatus = (current.status || 'pending').toLowerCase();
  const nextStatus = String(req.body.status || 'approved').toLowerCase();
  if (!['approved', 'rejected', 'cancelled'].includes(nextStatus)) {
    return res.status(400).json({ detail: 'Status must be approved, rejected, or cancelled.' });
  }

  const days = current.days_requested || 1;
  const empId = current.employee?.id || current.user?.id || 2;
  const empName = current.user?.first_name || current.employee?.first_name || 'Employee';
  const empEmail = current.user?.email || current.employee?.email || '';

  if (prevStatus === 'pending') {
    if (nextStatus === 'approved') {
      syncLeaveQuota(empId, empName, empEmail, current.leave_type, -days, days, current.branch, current.organisation);
    } else {
      syncLeaveQuota(empId, empName, empEmail, current.leave_type, -days, 0, current.branch, current.organisation);
    }
  } else if (prevStatus === 'approved' && nextStatus !== 'approved') {
    syncLeaveQuota(empId, empName, empEmail, current.leave_type, 0, -days, current.branch, current.organisation);
  }

  leaveRequests[index] = {
    ...current,
    status: nextStatus,
    approved_by: { id: req.user?.id || 1, name: req.user?.name || 'Alexander Hamilton' },
    approved_date: new Date().toISOString(),
    rejection_reason: nextStatus === 'rejected' ? (req.body.rejection_reason || 'Declined by administrator') : current.rejection_reason,
  };

  pushNotification({
    title: `Leave Request ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
    message: `${empName}'s ${current.leave_type} (${current.from_date} to ${current.to_date}) has been ${nextStatus}.`,
    notification_type: 'Leave',
    notification_sub_type: 'Decision',
    link: '/leave/leave-requests',
    branch: current.branch || 1,
    organisation: current.organisation || 1,
  });

  return res.json(leaveRequests[index]);
}

// Leave Quotas
function getLeaveQuotas(req, res) {
  let filtered = applyScopeFilter(req, leaveQuotas);
  const role = (req.user?.role || '').toLowerCase();

  if (role !== 'admin' && !req.user?.is_superuser) {
    filtered = filtered.filter((q) => q.employee?.id === req.user?.id || q.employee?.email === req.user?.email);
  }
  if (req.query.employee) {
    const empId = parseInt(req.query.employee, 10);
    filtered = filtered.filter((q) => q.employee?.id === empId);
  }
  if (req.query.year) {
    const y = parseInt(req.query.year, 10);
    filtered = filtered.filter((q) => q.year === y);
  }
  if (req.query.leave_type) {
    const ltId = parseInt(req.query.leave_type, 10);
    filtered = filtered.filter((q) => q.leave_type?.id === ltId);
  }

  return res.json(formatPaginatedResponse(req, filtered));
}

function createLeaveQuota(req, res) {
  const newItem = {
    id: leaveQuotas.reduce((max, q) => Math.max(max, q.id || 0), 0) + 1,
    ...req.body,
    branch: req.body.branch || req.user?.branch?.id || 1,
    organisation: req.user?.organization?.id || 1,
    last_updated: new Date().toISOString(),
  };
  leaveQuotas.push(newItem);
  return res.status(201).json(newItem);
}

function updateLeaveQuota(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = leaveQuotas.findIndex((q) => q.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  leaveQuotas[index] = { ...leaveQuotas[index], ...req.body, last_updated: new Date().toISOString() };
  return res.json(leaveQuotas[index]);
}

function deleteLeaveQuota(req, res) {
  const id = parseInt(req.params.id, 10);
  leaveQuotas = leaveQuotas.filter((q) => q.id !== id);
  return res.status(204).send();
}

function getAnnualLeaveQuotas(req, res) {
  return getLeaveQuotas(req, res);
}

function createAnnualLeaveQuota(req, res) {
  return createLeaveQuota(req, res);
}

// Holidays
function getHolidays(req, res) {
  let filtered = applyScopeFilter(req, holidays);
  if (req.query.year) {
    const y = String(req.query.year);
    filtered = filtered.filter((h) => String(h.date || '').startsWith(y));
  }
  if (req.query.month) {
    const m = parseInt(req.query.month, 10);
    filtered = filtered.filter((h) => new Date(h.date).getMonth() + 1 === m);
  }
  if (req.query.type) {
    filtered = filtered.filter((h) => (h.type || '').toLowerCase() === String(req.query.type).toLowerCase());
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createHoliday(req, res) {
  if (!(req.body.name || '').trim()) {
    return res.status(400).json({ detail: 'Holiday name is required.' });
  }
  const branchId = parseInt(req.body.branch, 10) || req.user?.branch?.id || 1;
  const newItem = {
    id: holidays.reduce((max, h) => Math.max(max, h.id || 0), 0) + 1,
    name: req.body.name,
    date: req.body.date || '2026-12-31',
    type: req.body.type || 'public',
    description: req.body.description || '',
    is_active: true,
    branch: typeof req.body.branch === 'object' ? req.body.branch : { id: branchId, name: branchId === 3 ? 'South Campus (Org B)' : 'Main Campus (Central)' },
    organisation: req.user?.organization?.id || (branchId === 3 ? 2 : 1),
  };
  holidays.push(newItem);
  return res.status(201).json(newItem);
}

function updateHoliday(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = holidays.findIndex((h) => h.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  holidays[index] = { ...holidays[index], ...req.body };
  return res.json(holidays[index]);
}

function deleteHoliday(req, res) {
  const id = parseInt(req.params.id, 10);
  holidays = holidays.filter((h) => h.id !== id);
  return res.status(204).send();
}

module.exports = {
  getLeaveRequests,
  createLeaveRequest,
  updateLeaveRequest,
  deleteLeaveRequest,
  approveLeaveRequest,
  getLeaveQuotas,
  createLeaveQuota,
  updateLeaveQuota,
  deleteLeaveQuota,
  getAnnualLeaveQuotas,
  createAnnualLeaveQuota,
  getHolidays,
  createHoliday,
  updateHoliday,
  deleteHoliday,
};
