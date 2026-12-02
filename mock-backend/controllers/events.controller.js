/**
 * Events, Announcements & Notifications Controller
 */
const {
  mockEvents,
  mockAnnouncements,
  mockNotifications,
  mockNotificationTypes,
  defaultNotificationPreferences,
} = require('../data/events.data');
const { formatPaginatedResponse, applyScopeFilter } = require('../utils/response');

let events = [...mockEvents];
let announcements = [...mockAnnouncements];
let notifications = [...mockNotifications];
const userNotificationPreferences = new Map();

function getOrgId(req) {
  return req.user?.organization?.id || req.persona?.organization?.id || 1;
}

function getUserId(req) {
  return req.user?.id || 1;
}

function pushNotification({
  title,
  message,
  notification_type = 'Task',
  notification_sub_type = 'Update',
  link = '/(tabs)/notifications',
  branch = 1,
  organisation = 1,
  created_by = { first_name: 'System', last_name: 'Alert', email: 'system@visionariesai.com' },
}) {
  const nextId = notifications.reduce((max, n) => Math.max(max, n.id), 0) + 1;
  const item = {
    id: nextId,
    title,
    message,
    link,
    is_read: false,
    notification_type,
    notification_sub_type,
    created: new Date().toISOString(),
    branch,
    organisation,
    created_by,
  };
  notifications.unshift(item);
  return item;
}

function isAudienceVisible(audience, userRole, isSuperuser) {
  if (isSuperuser) return true;
  const target = (audience || 'all').toLowerCase();
  const role = (userRole || '').toLowerCase();
  if (target === 'all') return true;
  if (role === 'admin' || role === 'branch_admin') return true;
  if (target === 'staff') {
    return ['teacher', 'accountant', 'admin', 'branch_admin'].includes(role);
  }
  if (target === 'teachers') {
    return role === 'teacher';
  }
  if (target === 'students') {
    return role === 'student' || role === 'teacher';
  }
  if (target === 'parents') {
    return role === 'parent' || role === 'teacher';
  }
  return true;
}

function serializeEvent(event, userId) {
  const rsvps = Array.isArray(event.rsvps) ? event.rsvps : [];
  return {
    ...event,
    rsvps,
    attendees_count: rsvps.length,
    is_rsvped: rsvps.includes(userId),
  };
}

// Events
function getEvents(req, res) {
  const userId = getUserId(req);
  let scoped = applyScopeFilter(req, events, 'branch');

  if (req.query.event_type) {
    const targetType = String(req.query.event_type).toLowerCase();
    scoped = scoped.filter((e) => (e.event_type || '').toLowerCase() === targetType);
  }

  if (req.query.search) {
    const q = String(req.query.search).toLowerCase();
    scoped = scoped.filter(
      (e) =>
        (e.title || '').toLowerCase().includes(q) ||
        (e.description || '').toLowerCase().includes(q) ||
        (e.location || '').toLowerCase().includes(q)
    );
  }

  if (req.query.status === 'upcoming') {
    const now = Date.now();
    scoped = scoped.filter((e) => new Date(e.start_date).getTime() >= now);
  } else if (req.query.status === 'past') {
    const now = Date.now();
    scoped = scoped.filter((e) => new Date(e.start_date).getTime() < now);
  }

  const serialized = scoped.map((e) => serializeEvent(e, userId));
  return res.json(formatPaginatedResponse(req, serialized));
}

function createEvent(req, res) {
  const title = String(req.body.title || req.body.name || '').trim();
  if (!title) {
    return res.status(400).json({ error: 'ValidationError', detail: 'Event title is required.' });
  }

  const startDate = req.body.start_date ? new Date(req.body.start_date) : new Date();
  const endDate = req.body.end_date ? new Date(req.body.end_date) : new Date(startDate.getTime() + 3600000);
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    return res.status(400).json({ error: 'ValidationError', detail: 'Valid start_date and end_date are required.' });
  }
  if (endDate.getTime() < startDate.getTime()) {
    return res.status(400).json({ error: 'ValidationError', detail: 'Event end_date cannot be earlier than start_date.' });
  }

  const userId = getUserId(req);
  const orgId = getOrgId(req);
  const branchId = req.body.branch || req.user?.branch?.id || 1;
  const nextId = events.reduce((max, e) => Math.max(max, e.id), 0) + 1;

  const newItem = {
    id: nextId,
    title,
    description: req.body.description || '',
    start_date: startDate.toISOString(),
    end_date: endDate.toISOString(),
    location: req.body.location || 'Campus Auditorium',
    event_type: req.body.event_type || 'General',
    organizer: req.body.organizer || req.user?.name || 'Administration',
    is_active: req.body.is_active !== undefined ? Boolean(req.body.is_active) : true,
    branch: branchId,
    organisation: orgId,
    rsvps: [userId],
    created: new Date().toISOString(),
  };
  events.unshift(newItem);

  pushNotification({
    title: `New Event: ${newItem.title}`,
    message: `${newItem.title} scheduled at ${newItem.location} on ${startDate.toISOString().slice(0, 10)}.`,
    notification_type: 'Event',
    notification_sub_type: newItem.event_type,
    link: '/(tabs)/events',
    branch: branchId,
    organisation: orgId,
  });

  return res.status(201).json(serializeEvent(newItem, userId));
}

function getEventById(req, res) {
  const id = parseInt(req.params.id, 10);
  const userId = getUserId(req);
  const orgId = getOrgId(req);
  const item = events.find((e) => e.id === id);
  if (!item) return res.status(404).json({ detail: 'Event not found' });
  if ((item.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization event.' });
  }
  return res.json(serializeEvent(item, userId));
}

function updateEvent(req, res) {
  const id = parseInt(req.params.id, 10);
  const userId = getUserId(req);
  const orgId = getOrgId(req);
  const index = events.findIndex((e) => e.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Event not found' });
  if ((events[index].organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization event.' });
  }

  const nextStart = req.body.start_date ? new Date(req.body.start_date) : new Date(events[index].start_date);
  const nextEnd = req.body.end_date ? new Date(req.body.end_date) : new Date(events[index].end_date);
  if (isNaN(nextStart.getTime()) || isNaN(nextEnd.getTime()) || nextEnd.getTime() < nextStart.getTime()) {
    return res.status(400).json({ error: 'ValidationError', detail: 'Invalid event date range: end_date must be >= start_date.' });
  }

  events[index] = {
    ...events[index],
    ...req.body,
    title: req.body.title || req.body.name || events[index].title,
    start_date: nextStart.toISOString(),
    end_date: nextEnd.toISOString(),
  };
  return res.json(serializeEvent(events[index], userId));
}

function deleteEvent(req, res) {
  const id = parseInt(req.params.id, 10);
  const orgId = getOrgId(req);
  const index = events.findIndex((e) => e.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Event not found' });
  if ((events[index].organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization event.' });
  }
  events.splice(index, 1);
  return res.status(204).send();
}

function rsvpEvent(req, res) {
  const id = parseInt(req.params.id, 10);
  const userId = getUserId(req);
  const orgId = getOrgId(req);
  const index = events.findIndex((e) => e.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Event not found' });
  if ((events[index].organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization event RSVP.' });
  }

  const currentRsvps = Array.isArray(events[index].rsvps) ? [...events[index].rsvps] : [];
  const requestedAction = req.body?.status; // optional 'going' | 'cancelled'
  const exists = currentRsvps.includes(userId);

  if (requestedAction === 'cancelled' || (!requestedAction && exists)) {
    events[index].rsvps = currentRsvps.filter((uid) => uid !== userId);
  } else if (!exists) {
    events[index].rsvps = [...currentRsvps, userId];
    pushNotification({
      title: `RSVP Confirmed: ${events[index].title}`,
      message: `You are registered for ${events[index].title} at ${events[index].location}.`,
      notification_type: 'Event',
      notification_sub_type: 'RSVP',
      link: '/(tabs)/events',
      branch: events[index].branch || 1,
      organisation: orgId,
    });
  }

  return res.json(serializeEvent(events[index], userId));
}

// Announcements
function getAnnouncements(req, res) {
  const userId = getUserId(req);
  const userRole = (req.user?.role || '').toLowerCase();
  const isSuperuser = Boolean(req.user?.is_superuser);
  const canManage = isSuperuser || ['admin', 'branch_admin', 'teacher'].includes(userRole);
  const includeInactive = req.query.include_inactive === 'true' && canManage;
  const now = Date.now();

  let scoped = applyScopeFilter(req, announcements, 'branch');

  scoped = scoped.filter((a) => {
    if (!includeInactive) {
      if (a.is_active === false) return false;
      if (a.expires_at && new Date(a.expires_at).getTime() < now) return false;
    }
    return isAudienceVisible(a.audience, userRole, isSuperuser);
  });

  if (req.query.audience) {
    const aud = String(req.query.audience).toLowerCase();
    scoped = scoped.filter((a) => (a.audience || 'all').toLowerCase() === aud);
  }

  if (req.query.search) {
    const q = String(req.query.search).toLowerCase();
    scoped = scoped.filter(
      (a) =>
        (a.title || '').toLowerCase().includes(q) ||
        (a.message || '').toLowerCase().includes(q)
    );
  }

  const enriched = scoped.map((a) => ({
    ...a,
    is_read: Array.isArray(a.read_by) ? a.read_by.includes(userId) : false,
  }));

  return res.json(formatPaginatedResponse(req, enriched));
}

function createAnnouncement(req, res) {
  const hasExplicitEmptyTitle = req.body.title !== undefined && String(req.body.title).trim() === '';
  const hasExplicitEmptyMessage = req.body.message !== undefined && String(req.body.message).trim() === '';
  const title = String(req.body.title || req.body.name || '').trim();
  const message = String(req.body.message || req.body.description || req.body.name || '').trim();
  if (hasExplicitEmptyTitle || hasExplicitEmptyMessage || !title || !message) {
    return res.status(400).json({ error: 'ValidationError', detail: 'Announcement title and message are required.' });
  }

  const userId = getUserId(req);
  const orgId = getOrgId(req);
  const branchId = req.body.branch || req.user?.branch?.id || 1;
  const nextId = announcements.reduce((max, a) => Math.max(max, a.id), 0) + 1;
  const isActive = req.body.is_active !== undefined ? Boolean(req.body.is_active) : true;

  const newItem = {
    id: nextId,
    title,
    message,
    category: req.body.category || 'General',
    priority: req.body.priority || 'medium',
    audience: (req.body.audience || 'all').toLowerCase(),
    is_active: isActive,
    published_at: isActive ? new Date().toISOString() : null,
    expires_at: req.body.expires_at || null,
    read_by: [userId],
    author: req.user?.name || req.body.author || 'Admin',
    branch: branchId,
    organisation: orgId,
    created: new Date().toISOString(),
  };
  announcements.unshift(newItem);

  if (isActive) {
    pushNotification({
      title: `Notice: ${newItem.title}`,
      message: newItem.message.slice(0, 120),
      notification_type: 'Announcement',
      notification_sub_type: newItem.category,
      link: '/(tabs)/events',
      branch: branchId,
      organisation: orgId,
    });
  }

  return res.status(201).json({ ...newItem, is_read: true });
}

function getAnnouncementById(req, res) {
  const id = parseInt(req.params.id, 10);
  const userId = getUserId(req);
  const orgId = getOrgId(req);
  const item = announcements.find((a) => a.id === id);
  if (!item) return res.status(404).json({ detail: 'Announcement not found' });
  if ((item.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization announcement.' });
  }
  if (!isAudienceVisible(item.audience, req.user?.role, req.user?.is_superuser)) {
    return res.status(403).json({ detail: 'Access denied. Announcement not targeted to your role.' });
  }
  return res.json({
    ...item,
    is_read: Array.isArray(item.read_by) ? item.read_by.includes(userId) : false,
  });
}

function updateAnnouncement(req, res) {
  const id = parseInt(req.params.id, 10);
  const userId = getUserId(req);
  const orgId = getOrgId(req);
  const index = announcements.findIndex((a) => a.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Announcement not found' });
  if ((announcements[index].organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization announcement.' });
  }

  announcements[index] = {
    ...announcements[index],
    ...req.body,
    audience: req.body.audience ? String(req.body.audience).toLowerCase() : announcements[index].audience,
  };
  return res.json({
    ...announcements[index],
    is_read: Array.isArray(announcements[index].read_by) ? announcements[index].read_by.includes(userId) : false,
  });
}

function deleteAnnouncement(req, res) {
  const id = parseInt(req.params.id, 10);
  const orgId = getOrgId(req);
  const index = announcements.findIndex((a) => a.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Announcement not found' });
  if ((announcements[index].organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization announcement.' });
  }
  announcements.splice(index, 1);
  return res.status(204).send();
}

function markAnnouncementRead(req, res) {
  const id = parseInt(req.params.id, 10);
  const userId = getUserId(req);
  const orgId = getOrgId(req);
  const item = announcements.find((a) => a.id === id);
  if (!item) return res.status(404).json({ detail: 'Announcement not found' });
  if ((item.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization announcement.' });
  }
  if (!Array.isArray(item.read_by)) item.read_by = [];
  if (!item.read_by.includes(userId)) {
    item.read_by.push(userId);
  }
  return res.json({ ...item, is_read: true });
}

// Notifications
function getNotifications(req, res) {
  let scoped = applyScopeFilter(req, notifications, 'branch');
  const unreadCount = scoped.filter((n) => !n.is_read).length;

  if (req.query.notification_type) {
    const typeFilter = String(req.query.notification_type).toLowerCase();
    scoped = scoped.filter((n) => (n.notification_type || '').toLowerCase() === typeFilter);
  }
  if (req.query.unread_only === 'true') {
    scoped = scoped.filter((n) => !n.is_read);
  }

  return res.json({
    ...formatPaginatedResponse(req, scoped),
    unread_count: unreadCount,
  });
}

function markNotificationRead(req, res) {
  const id = parseInt(req.params.id, 10);
  const orgId = getOrgId(req);
  const item = notifications.find((n) => n.id === id);
  if (!item) {
    return res.status(404).json({ detail: 'Notification not found' });
  }
  if ((item.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization notification.' });
  }
  item.is_read = req.body.is_read !== undefined ? Boolean(req.body.is_read) : true;
  return res.json(item);
}

function markAllNotificationsRead(req, res) {
  const orgId = getOrgId(req);
  notifications.forEach((n) => {
    if (req.user?.is_superuser || (n.organisation || 1) === orgId) {
      n.is_read = true;
    }
  });
  return res.json({ status: 'ok', message: 'All notifications marked as read' });
}

function getNotificationTypes(req, res) {
  return res.json(mockNotificationTypes);
}

function getNotificationPreferences(req, res) {
  const userId = getUserId(req);
  if (!userNotificationPreferences.has(userId)) {
    userNotificationPreferences.set(userId, {
      ...defaultNotificationPreferences,
      categories: { ...defaultNotificationPreferences.categories },
    });
  }
  return res.json(userNotificationPreferences.get(userId));
}

function updateNotificationPreferences(req, res) {
  const userId = getUserId(req);
  const current = userNotificationPreferences.get(userId) || {
    ...defaultNotificationPreferences,
    categories: { ...defaultNotificationPreferences.categories },
  };
  const updated = {
    ...current,
    ...req.body,
    devicePushSupported: false,
    categories: {
      ...current.categories,
      ...(req.body.categories || {}),
    },
    updated_at: new Date().toISOString(),
  };
  userNotificationPreferences.set(userId, updated);
  return res.json(updated);
}

module.exports = {
  getEvents,
  createEvent,
  getEventById,
  updateEvent,
  deleteEvent,
  rsvpEvent,
  getAnnouncements,
  createAnnouncement,
  getAnnouncementById,
  updateAnnouncement,
  deleteAnnouncement,
  markAnnouncementRead,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getNotificationTypes,
  getNotificationPreferences,
  updateNotificationPreferences,
  pushNotification,
};
