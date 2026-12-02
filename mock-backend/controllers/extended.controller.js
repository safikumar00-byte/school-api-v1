/**
 * Extended Frontend Screens Controller (Wallet, Food Court, Sports, Library, etc.)
 */
const {
  mockWallet,
  mockFoodCourt,
  mockSports,
  mockLibrary,
  mockTimesheet,
  mockInvoices,
  mockExpenseClaims,
  mockRewards,
} = require('../data/extended.data');
const { formatPaginatedResponse } = require('../utils/response');

// Wallet
function getWalletBalance(req, res) {
  return res.json(mockWallet);
}

function getWalletTransactions(req, res) {
  return res.json(formatPaginatedResponse(req, mockWallet.recent_transactions));
}

function topupWallet(req, res) {
  const amount = parseFloat(req.body.amount) || 1000;
  mockWallet.balance += amount;
  const newTxn = {
    id: `TXN${Date.now()}`,
    description: 'Wallet Top-up (Online Payment)',
    amount,
    date: new Date().toISOString(),
    type: 'credit',
    category: 'Top-up',
  };
  mockWallet.recent_transactions.unshift(newTxn);
  return res.status(201).json({ detail: 'Wallet topped up successfully.', balance: mockWallet.balance, transaction: newTxn });
}

// Food Court
function getFoodCourtMenu(req, res) {
  return res.json({
    categories: mockFoodCourt.categories,
    menu: mockFoodCourt.menu,
  });
}

function getFoodCourtOrders(req, res) {
  return res.json(formatPaginatedResponse(req, mockFoodCourt.orders));
}

function createFoodCourtOrder(req, res) {
  const order = {
    id: `ORD-${Date.now()}`,
    items: req.body.items || [],
    total: req.body.total || 100,
    status: 'Preparing',
    date: new Date().toISOString(),
  };
  mockFoodCourt.orders.unshift(order);
  return res.status(201).json(order);
}

// Sports
function getSportsTeams(req, res) {
  return res.json(mockSports.teams);
}

function getSportsMatches(req, res) {
  return res.json(mockSports.matches);
}

function getSportsRecommendations(req, res) {
  return res.json(mockSports.recommendations);
}

// Library
function getLibraryResources(req, res) {
  return res.json(formatPaginatedResponse(req, mockLibrary.resources));
}

function getECourses(req, res) {
  return res.json(formatPaginatedResponse(req, mockLibrary.ecourses));
}

// Timesheet
function getTimesheet(req, res) {
  return res.json(formatPaginatedResponse(req, mockTimesheet));
}

function createTimesheetEntry(req, res) {
  const newItem = {
    id: mockTimesheet.length + 1,
    ...req.body,
    status: 'Submitted',
  };
  mockTimesheet.unshift(newItem);
  return res.status(201).json(newItem);
}

// Invoices
function getInvoices(req, res) {
  return res.json(formatPaginatedResponse(req, mockInvoices));
}

function createInvoice(req, res) {
  const newItem = {
    id: mockInvoices.length + 1,
    invoice_number: req.body.invoice_number || `INV-2026-${String(mockInvoices.length + 1).padStart(4, '0')}`,
    invoiceNumber: req.body.invoice_number || req.body.invoiceNumber || `INV-2026-${String(mockInvoices.length + 1).padStart(4, '0')}`,
    customer_name: req.body.recipientName || req.body.customer_name || 'Student / Parent',
    recipientName: req.body.recipientName || req.body.customer_name || 'Student / Parent',
    recipientEmail: req.body.recipientEmail || 'billing@visionariesai.com',
    type: req.body.type || 'fee',
    amount: parseFloat(req.body.amount) || 1500,
    dueDate: req.body.dueDate || req.body.due_date || '2026-12-31',
    due_date: req.body.due_date || req.body.dueDate || '2026-12-31',
    issueDate: req.body.issueDate || req.body.issue_date || new Date().toISOString().split('T')[0],
    issue_date: req.body.issue_date || req.body.issueDate || new Date().toISOString().split('T')[0],
    status: req.body.status || 'due',
    description: req.body.description || 'Academic Invoice',
    items: req.body.items || [
      { description: 'Tuition Fee', quantity: 1, rate: parseFloat(req.body.amount) || 1500, amount: parseFloat(req.body.amount) || 1500 },
    ],
  };
  mockInvoices.unshift(newItem);
  return res.status(201).json(newItem);
}

function updateInvoice(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = mockInvoices.findIndex((inv) => inv.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Invoice not found.' });
  mockInvoices[index] = { ...mockInvoices[index], ...req.body };
  return res.json(mockInvoices[index]);
}

// Expense Claims
function getExpenseClaims(req, res) {
  return res.json(formatPaginatedResponse(req, mockExpenseClaims));
}

function createExpenseClaim(req, res) {
  const newItem = {
    id: mockExpenseClaims.length + 1,
    ...req.body,
    status: 'Pending Review',
  };
  mockExpenseClaims.unshift(newItem);
  return res.status(201).json(newItem);
}

function updateExpenseClaim(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = mockExpenseClaims.findIndex((claim) => claim.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Expense claim not found.' });
  mockExpenseClaims[index] = { ...mockExpenseClaims[index], ...req.body };
  return res.json(mockExpenseClaims[index]);
}

// Rewards
function getOrgId(req) {
  return req.user?.organization?.id || req.persona?.organization?.id || 1;
}

function getScopedFoodCourtOrders(req, res) {
  const orgId = getOrgId(req);
  const scoped = (mockFoodCourt.orders || []).filter((o) => (o.organisation || 1) === orgId);
  return res.json(formatPaginatedResponse(req, scoped));
}

function createScopedFoodCourtOrder(req, res) {
  const orgId = getOrgId(req);
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  if (items.length === 0) {
    return res.status(400).json({ error: 'ValidationError', detail: 'Order must contain at least one item.' });
  }
  const total = Number(req.body.total) || items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0);
  const order = {
    id: `ORD-${Date.now().toString().slice(-4)}`,
    items,
    total,
    status: 'Preparing',
    payment_method: req.body.payment_method || 'wallet',
    user_id: req.user?.id || 1,
    customer_name: req.user?.name || 'Campus User',
    branch: req.body.branch || req.user?.branch?.id || 1,
    organisation: orgId,
    timestamp: new Date().toISOString(),
  };
  mockFoodCourt.orders.unshift(order);
  try {
    const { pushNotification } = require('./events.controller');
    pushNotification({
      title: `Food Court Order ${order.id} Placed`,
      message: `Order total ₹${order.total} (${items.length} items) is now Preparing.`,
      notification_type: 'Task',
      notification_sub_type: 'Food Court',
      link: '/(tabs)/foodcourt',
      branch: order.branch,
      organisation: orgId,
    });
  } catch {
    // non-fatal
  }
  return res.status(201).json(order);
}

function updateFoodCourtOrder(req, res) {
  const orgId = getOrgId(req);
  const id = String(req.params.id);
  const order = (mockFoodCourt.orders || []).find((o) => String(o.id) === id);
  if (!order) return res.status(404).json({ detail: 'Order not found' });
  if ((order.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization food court order.' });
  }
  if (req.body.status) {
    order.status = req.body.status;
  }
  order.updated_at = new Date().toISOString();
  return res.json(order);
}

function addFoodCourtMenuItem(req, res) {
  const name = String(req.body.name || '').trim();
  const price = Number(req.body.price);
  if (!name || isNaN(price) || price <= 0) {
    return res.status(400).json({ error: 'ValidationError', detail: 'Valid item name and positive price are required.' });
  }
  const category = req.body.category || 'Snacks';
  if (Array.isArray(mockFoodCourt.categories) && !mockFoodCourt.categories.includes(category)) {
    mockFoodCourt.categories.push(category);
  }
  const nextId = mockFoodCourt.menu.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const newItem = {
    id: nextId,
    name,
    category,
    price,
    rating: 4.5,
    available: req.body.available !== undefined ? Boolean(req.body.available) : true,
    calories: Number(req.body.calories) || 250,
    image: '🍽️',
  };
  mockFoodCourt.menu.unshift(newItem);
  return res.status(201).json(newItem);
}

function getScopedSportsTeams(req, res) {
  const orgId = getOrgId(req);
  const userId = req.user?.id || 1;
  const scoped = (mockSports.teams || [])
    .filter((t) => (t.organisation || 1) === orgId)
    .map((t) => {
      const memberCount = Array.isArray(t.members) ? t.members.length : Number(t.members || 0);
      return {
        ...t,
        members_count: memberCount,
        member_ids: Array.isArray(t.member_ids) ? t.member_ids : [],
        is_member: Array.isArray(t.member_ids) ? t.member_ids.includes(userId) : false,
      };
    });
  return res.json(scoped);
}

function createSportsTeam(req, res) {
  const orgId = getOrgId(req);
  const name = String(req.body.name || '').trim();
  if (!name) {
    return res.status(400).json({ error: 'ValidationError', detail: 'Team name is required.' });
  }
  const nextId = String(mockSports.teams.reduce((max, t) => Math.max(max, parseInt(t.id, 10) || 0), 0) + 1);
  const newTeam = {
    id: nextId,
    name,
    sport: req.body.sport || 'Athletics',
    coach: req.body.coach || req.user?.name || 'Sports Coach',
    members: [req.user?.name || 'Captain'],
    member_ids: [req.user?.id || 1],
    wins: 0,
    losses: 0,
    draws: 0,
    schedule: req.body.schedule || 'Mon & Wed, 4:00 PM',
    organisation: orgId,
  };
  mockSports.teams.unshift(newTeam);
  return res.status(201).json({ ...newTeam, members_count: 1, is_member: true });
}

function joinSportsTeam(req, res) {
  const orgId = getOrgId(req);
  const userId = req.user?.id || 1;
  const userName = req.user?.name || `Member ${userId}`;
  const reqId = String(req.params.id);
  const team = (mockSports.teams || []).find((t) => String(t.id) === reqId);
  if (!team) return res.status(404).json({ detail: 'Team not found' });
  if ((team.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization sports team.' });
  }
  if (!Array.isArray(team.member_ids)) team.member_ids = [];
  const exists = team.member_ids.includes(userId);
  if (exists) {
    team.member_ids = team.member_ids.filter((uid) => uid !== userId);
    if (Array.isArray(team.members)) {
      team.members = team.members.filter((m) => m !== userName);
    }
  } else {
    team.member_ids.push(userId);
    if (Array.isArray(team.members) && !team.members.includes(userName)) {
      team.members.push(userName);
    }
  }
  const memberCount = Array.isArray(team.members) ? team.members.length : Number(team.members || 0);
  return res.json({ ...team, members_count: memberCount, is_member: !exists });
}

function getScopedSportsMatches(req, res) {
  const orgId = getOrgId(req);
  const scoped = (mockSports.matches || []).filter((m) => (m.organisation || 1) === orgId);
  return res.json(scoped);
}

function createSportsMatch(req, res) {
  const orgId = getOrgId(req);
  const title = String(req.body.title || req.body.teamA || '').trim();
  if (!title) {
    return res.status(400).json({ error: 'ValidationError', detail: 'Match title or teams are required.' });
  }
  const nextId = `M-${mockSports.matches.length + 1}`;
  const match = {
    id: nextId,
    teamA: req.body.teamA || title,
    teamB: req.body.teamB || 'Visiting Squad',
    title,
    sport: req.body.sport || 'Sports',
    date: req.body.date || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    time: req.body.time || '4:00 PM',
    location: req.body.venue || req.body.location || 'Main Ground',
    status: req.body.status || 'scheduled',
    notes: req.body.notes || '',
    score: req.body.score || null,
    organisation: orgId,
  };
  mockSports.matches.unshift(match);
  return res.status(201).json(match);
}

function updateSportsMatch(req, res) {
  const orgId = getOrgId(req);
  const reqId = String(req.params.id);
  const match = (mockSports.matches || []).find((m) => String(m.id) === reqId);
  if (!match) return res.status(404).json({ detail: 'Match not found' });
  if ((match.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization match.' });
  }
  Object.assign(match, req.body);
  return res.json(match);
}

function getScopedLibraryResources(req, res) {
  const orgId = getOrgId(req);
  const userId = req.user?.id || 1;
  let scoped = (mockLibrary.resources || []).filter((r) => (r.organisation || 1) === orgId);
  if (req.query.search) {
    const q = String(req.query.search).toLowerCase();
    scoped = scoped.filter(
      (r) =>
        (r.title || '').toLowerCase().includes(q) ||
        (r.author || '').toLowerCase().includes(q) ||
        (r.category || '').toLowerCase().includes(q)
    );
  }
  if (req.query.category) {
    const cat = String(req.query.category).toLowerCase();
    scoped = scoped.filter((r) => (r.category || '').toLowerCase() === cat);
  }
  const enriched = scoped.map((r) => {
    const avail = Number(r.available_copies ?? r.available ?? 0);
    return {
      ...r,
      available_copies: avail,
      borrowed_by_me: Array.isArray(r.borrowed_by) ? r.borrowed_by.includes(userId) : false,
    };
  });
  return res.json(formatPaginatedResponse(req, enriched));
}

function borrowLibraryResource(req, res) {
  const orgId = getOrgId(req);
  const userId = req.user?.id || 1;
  const id = parseInt(req.params.id, 10);
  const resource = (mockLibrary.resources || []).find((r) => r.id === id);
  if (!resource) return res.status(404).json({ detail: 'Library resource not found' });
  if ((resource.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization library resource.' });
  }
  if (!Array.isArray(resource.borrowed_by)) resource.borrowed_by = [];
  if (resource.borrowed_by.includes(userId)) {
    return res.status(400).json({ error: 'AlreadyBorrowed', detail: 'You have already borrowed this resource.' });
  }
  const currentAvail = Number(resource.available_copies ?? 0);
  if (currentAvail <= 0) {
    return res.status(400).json({ error: 'Unavailable', detail: 'No copies currently available for checkout.' });
  }
  resource.available_copies = Math.max(0, currentAvail - 1);
  resource.borrowed_by.push(userId);
  return res.json({ ...resource, borrowed_by_me: true });
}

function returnLibraryResource(req, res) {
  const orgId = getOrgId(req);
  const userId = req.user?.id || 1;
  const id = parseInt(req.params.id, 10);
  const resource = (mockLibrary.resources || []).find((r) => r.id === id);
  if (!resource) return res.status(404).json({ detail: 'Library resource not found' });
  if ((resource.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization library resource.' });
  }
  if (!Array.isArray(resource.borrowed_by)) resource.borrowed_by = [];
  if (resource.borrowed_by.includes(userId)) {
    resource.borrowed_by = resource.borrowed_by.filter((uid) => uid !== userId);
    resource.available_copies = Number(resource.available_copies ?? 0) + 1;
  }
  return res.json({ ...resource, borrowed_by_me: false });
}

function getScopedECourses(req, res) {
  const orgId = getOrgId(req);
  const userId = req.user?.id || 1;
  let scoped = (mockLibrary.ecourses || []).filter((c) => (c.organisation || 1) === orgId);
  if (req.query.search) {
    const q = String(req.query.search).toLowerCase();
    scoped = scoped.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.instructor || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q)
    );
  }
  const enriched = scoped.map((c) => {
    const enrolledList = Array.isArray(c.enrolled_users) ? c.enrolled_users : [11];
    return {
      ...c,
      progress_percent: Number(c.progress_percent ?? 0),
      is_enrolled: enrolledList.includes(userId),
    };
  });
  return res.json(formatPaginatedResponse(req, enriched));
}

function enrollECourse(req, res) {
  const orgId = getOrgId(req);
  const userId = req.user?.id || 1;
  const id = parseInt(req.params.id, 10);
  const course = (mockLibrary.ecourses || []).find((c) => c.id === id);
  if (!course) return res.status(404).json({ detail: 'Course not found' });
  if ((course.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization course.' });
  }
  if (!Array.isArray(course.enrolled_users)) course.enrolled_users = [11];
  if (!course.enrolled_users.includes(userId)) {
    course.enrolled_users.push(userId);
    course.enrolled_students = (Number(course.enrolled_students) || 0) + 1;
  }
  return res.json({ ...course, is_enrolled: true });
}

function updateECourseProgress(req, res) {
  const orgId = getOrgId(req);
  const userId = req.user?.id || 1;
  const id = parseInt(req.params.id, 10);
  const course = (mockLibrary.ecourses || []).find((c) => c.id === id);
  if (!course) return res.status(404).json({ detail: 'Course not found' });
  if ((course.organisation || 1) !== orgId && !req.user?.is_superuser) {
    return res.status(403).json({ detail: 'Access denied for cross-organization course.' });
  }
  const nextProgress = Math.max(0, Math.min(100, Number(req.body.progress ?? course.progress_percent ?? 0)));
  course.progress_percent = nextProgress;
  if (!Array.isArray(course.enrolled_users)) course.enrolled_users = [11];
  if (!course.enrolled_users.includes(userId)) {
    course.enrolled_users.push(userId);
  }
  return res.json({ ...course, is_enrolled: true });
}

function getScopedRewards(req, res) {
  const orgId = getOrgId(req);
  if (orgId === 2) {
    return res.json({
      points: 120,
      points_balance: 120,
      rank: 1,
      level: 'Campus Starter',
      badges: [
        { id: 101, name: 'Westside Pioneer', icon: '🌟', earned_date: '2026-11-01', description: 'Active St. Xavier member' },
      ],
      leaderboard: [
        { rank: 1, name: 'Eleanor Cross', points: 120, department: "St. Xavier's Westside" },
      ],
      history: [],
      catalog: [
        { id: 201, title: 'Library Printing Credits', cost: 100, category: 'Utility' },
      ],
    });
  }
  const currentPoints = Number(mockRewards.points_balance ?? mockRewards.points ?? 0);
  const catalog = Array.isArray(mockRewards.catalog) ? mockRewards.catalog : [
    { id: 1, title: 'Cafeteria Snack Voucher (₹100)', cost: 200, category: 'Dining' },
    { id: 2, title: 'Priority Library Book Hold', cost: 150, category: 'Library' },
    { id: 3, title: 'Campus Merchandise Tote Bag', cost: 500, category: 'Merch' },
  ];
  const history = Array.isArray(mockRewards.history) ? mockRewards.history : [
    { id: 1, title: 'Perfect Monthly Attendance Bonus', points: 150, type: 'earned', date: '2026-11-28' },
    { id: 2, title: 'Science Olympiad Participation', points: 100, type: 'earned', date: '2026-11-20' },
  ];
  return res.json({
    ...mockRewards,
    points: currentPoints,
    points_balance: currentPoints,
    catalog,
    history,
  });
}

function redeemReward(req, res) {
  const orgId = getOrgId(req);
  if (orgId === 2) {
    return res.status(400).json({ error: 'Unavailable', detail: 'Redemption catalog is not enabled for this trial tenant.' });
  }
  const cost = Number(req.body.cost || 0);
  const title = String(req.body.title || 'Reward Item').trim();
  const currentPoints = Number(mockRewards.points_balance ?? mockRewards.points ?? 0);
  if (cost <= 0 || cost > currentPoints) {
    return res.status(400).json({ error: 'InsufficientPoints', detail: 'Not enough reward points to redeem this item.' });
  }
  const nextPoints = currentPoints - cost;
  mockRewards.points_balance = nextPoints;
  mockRewards.points = nextPoints;
  if (!Array.isArray(mockRewards.history)) mockRewards.history = [];
  mockRewards.history.unshift({
    id: Date.now(),
    title: `Redeemed: ${title}`,
    points: -cost,
    type: 'redeemed',
    date: new Date().toISOString().slice(0, 10),
  });
  return res.json({
    points: nextPoints,
    points_balance: nextPoints,
    redeemed: title,
    history: mockRewards.history,
  });
}

function getRewards(req, res) {
  return getScopedRewards(req, res);
}

function getRewardsLeaderboard(req, res) {
  const orgId = getOrgId(req);
  if (orgId === 2) {
    return res.json([{ rank: 1, name: 'Eleanor Cross', points: 120, department: "St. Xavier's Westside" }]);
  }
  return res.json(mockRewards.leaderboard);
}

// Performance
function getEmployeePerformance(req, res) {
  return res.json({
    rating: 4.8,
    metrics: [
      { name: 'Syllabus Completion', score: '98%', status: 'Exceeds' },
      { name: 'Student Feedback Rating', score: '4.9 / 5', status: 'Exceptional' },
      { name: 'Punctuality & Attendance', score: '97%', status: 'Exceeds' },
      { name: 'Assignment Turnaround', score: '2.1 Days', status: 'Target Met' },
    ],
    goals: [
      { title: 'Publish AI in Secondary Education paper', progress: 70 },
      { title: 'Mentor Junior Math Olympiad team', progress: 90 },
    ],
  });
}

function getTaskPerformance(req, res) {
  return res.json({
    completion_rate: 94.2,
    on_time_submission_rate: 91.5,
    total_assigned: 48,
    completed: 45,
    pending: 3,
  });
}

// Explore / Search
function searchExplore(req, res) {
  const orgId = getOrgId(req);
  const q = String(req.query.q || req.query.search || '').trim().toLowerCase();

  const trending =
    orgId === 2
      ? [
          { title: 'Westside Annual Winter Gala', category: 'Events', route: '/(tabs)/events' },
          { title: 'Westside Campus Security Upgrade Notice', category: 'Notices', route: '/(tabs)/events' },
        ]
      : [
          { title: 'Annual Science & Robotics Exhibition', category: 'Events', route: '/(tabs)/events' },
          { title: 'Winter Inter-House Sports Meet', category: 'Sports', route: '/sports' },
          { title: 'Full-Stack Web Development E-Course', category: 'Library', route: '/library/ecourse' },
          { title: 'Campus Notice Board & Circulars', category: 'Announcements', route: '/(tabs)/events' },
        ];

  const recommendations = [
    { title: 'Messages & Parent-Teacher Chat', category: 'Communication', route: '/chat' },
    { title: 'Campus Food Court Menu', category: 'Campus Life', route: '/(tabs)/foodcourt' },
    { title: 'Library Digital Catalog', category: 'Library', route: '/library/resources' },
    { title: 'My Rewards & Leaderboard', category: 'Engagement', route: '/my-rewards' },
  ];

  const searchableItems = [
    ...trending,
    ...recommendations,
    ...(orgId === 1
      ? [
          ...(mockSports.teams || []).map((t) => ({
            title: `${t.name} (${t.sport})`,
            category: 'Sports',
            route: '/sports',
          })),
          ...(mockLibrary.resources || []).map((r) => ({
            title: `${r.title} - ${r.author}`,
            category: 'Library',
            route: '/library/resources',
          })),
          ...(mockLibrary.ecourses || []).map((c) => ({
            title: `${c.title} (${c.category})`,
            category: 'E-Course',
            route: '/library/ecourse',
          })),
        ]
      : []),
  ];

  const searchResults = q
    ? searchableItems.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.category || '').toLowerCase().includes(q)
      )
    : [];

  return res.json({
    trending: q ? trending.filter((t) => t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)) : trending,
    recommendations,
    searchResults,
  });
}

module.exports = {
  getWalletBalance,
  getWalletTransactions,
  topupWallet,
  getFoodCourtMenu,
  getFoodCourtOrders: getScopedFoodCourtOrders,
  createFoodCourtOrder: createScopedFoodCourtOrder,
  updateFoodCourtOrder,
  addFoodCourtMenuItem,
  getSportsTeams: getScopedSportsTeams,
  createSportsTeam,
  joinSportsTeam,
  getSportsMatches: getScopedSportsMatches,
  createSportsMatch,
  updateSportsMatch,
  getSportsRecommendations,
  getLibraryResources: getScopedLibraryResources,
  borrowLibraryResource,
  returnLibraryResource,
  getECourses: getScopedECourses,
  enrollECourse,
  updateECourseProgress,
  getTimesheet,
  createTimesheetEntry,
  getInvoices,
  createInvoice,
  updateInvoice,
  getExpenseClaims,
  createExpenseClaim,
  updateExpenseClaim,
  getRewards,
  redeemReward,
  getRewardsLeaderboard,
  getEmployeePerformance,
  getTaskPerformance,
  searchExplore,
};
