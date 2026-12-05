/**
 * Auth Controller
 */
const { mockOrganizations, mockUsers } = require('../data/auth.data');
const { MOCK_PERSONAS } = require('../auth-preview/mock-personas');

const PERSONA_USER_IDS = {
  admin: 1,
  branch_admin: 10,
  student: 11,
  teacher: 12,
  parent: 14,
  accountant: 15,
  org_b_admin: 16,
};

function resolveRequestBaseUrl(req) {
  if (process.env.PUBLIC_DEMO_API_URL) {
    return process.env.PUBLIC_DEMO_API_URL.replace(/\/+$/, '');
  }
  const host = req.get('host') || 'localhost:8000';
  const proto = req.headers['x-forwarded-proto'] || req.protocol || (host.includes('localhost') ? 'http' : 'https');
  return `${String(proto).split(',')[0].trim()}://${host}`;
}

function validateEmail(req, res) {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ detail: 'Email is required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const domain = cleanEmail.split('@')[1];

  const matchedPersona = MOCK_PERSONAS.find((p) => p.email.toLowerCase() === cleanEmail);
  const org = mockOrganizations.find((o) => o.domain === domain);
  const dynamicUrl = resolveRequestBaseUrl(req);

  return res.json({
    url: dynamicUrl,
    organization_name: matchedPersona?.organization?.name || org?.organization_name || 'VisionariesAI Demo School',
    is_active: org ? org.is_active : true,
  });
}

function getToken(req, res) {
  const { username } = req.body;
  if (!username) {
    return res.status(400).json({ detail: 'Username is required.' });
  }

  const cleanUsername = String(username).trim().toLowerCase();
  const matchedPersona = MOCK_PERSONAS.find(
    (p) => p.id.toLowerCase() === cleanUsername || p.email.toLowerCase() === cleanUsername
  );

  if (matchedPersona) {
    const resolvedId = PERSONA_USER_IDS[matchedPersona.id] || 2;
    return res.json({
      token: matchedPersona.token,
      user_id: resolvedId,
      email: matchedPersona.email,
      username: matchedPersona.id,
      is_superuser: matchedPersona.is_superuser,
      is_staff: matchedPersona.is_staff,
      is_active: true,
      role: matchedPersona.role,
      user_type: matchedPersona.user_type,
      organization: matchedPersona.organization,
      branch: matchedPersona.branch,
    });
  }

  const user = mockUsers.find(
    (u) => u.username === username || u.email.toLowerCase() === cleanUsername
  ) || mockUsers[0];

  return res.json({
    token: user.token || 'mock-token-admin-12345',
    user_id: user.id,
    email: user.email,
    username: user.username,
    is_superuser: user.is_superuser,
    is_staff: user.is_staff,
    is_active: user.is_active,
    role: user.role,
  });
}

function refreshToken(req, res) {
  return res.json({
    token: 'mock-refreshed-token-' + Date.now(),
  });
}

function logout(req, res) {
  return res.json({ detail: 'Successfully logged out.' });
}

module.exports = {
  validateEmail,
  getToken,
  refreshToken,
  logout,
};
