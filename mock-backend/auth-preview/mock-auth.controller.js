/**
 * Mock Auth Controller
 * Handles /api/mock-auth/ session initialization, inspection, invalidation, and persona switching
 */

const { createSession, getSession, invalidateSession } = require('./mock-session');
const { previewConfig, getPrimaryLanIp } = require('./preview-config');
const { MOCK_PERSONAS, getPersonaById } = require('./mock-personas');

const PERSONA_USER_IDS = {
  admin: 1,
  branch_admin: 10,
  student: 11,
  teacher: 12,
  parent: 14,
  accountant: 15,
  org_b_admin: 16,
};

// Security check: Never expose mock auth endpoints in production unless isolated public demo mode is explicitly opted in
function ensureDemoOrDevMode(req, res) {
  const hasProductionDbMarker = Boolean(process.env.PRODUCTION_DB_URL || process.env.DJANGO_SECRET_KEY);
  if (hasProductionDbMarker) {
    res.status(403).json({
      error: 'Forbidden',
      detail: 'Mock authentication is disabled whenever production secrets are present.',
    });
    return false;
  }
  const isProdNodeEnv = process.env.NODE_ENV === 'production';
  const isExplicitPublicDemo = process.env.ALLOW_PUBLIC_DEMO_MODE === 'true';
  if (isProdNodeEnv && !isExplicitPublicDemo) {
    res.status(403).json({
      error: 'Forbidden',
      detail: 'Mock authentication endpoints are strictly restricted to local development or explicit demo hosts.',
    });
    return false;
  }
  return true;
}

function handleCreateSession(req, res) {
  if (!ensureDemoOrDevMode(req, res)) return;

  const session = createSession(req.body || {});
  return res.status(200).json(session);
}

function handleGetSession(req, res) {
  if (!ensureDemoOrDevMode(req, res)) return;

  const session = getSession();
  if (!session) {
    return res.status(401).json({
      detail: 'No active mock preview session found.',
    });
  }
  return res.status(200).json(session);
}

function handleLogout(req, res) {
  if (!ensureDemoOrDevMode(req, res)) return;

  invalidateSession();
  return res.status(200).json({
    detail: 'Mock preview session invalidated successfully.',
    is_authenticated: false,
  });
}

function handleGetConfig(req, res) {
  if (!ensureDemoOrDevMode(req, res)) return;

  return res.status(200).json({
    ...previewConfig,
    activeLanIp: getPrimaryLanIp(),
  });
}

function handleGetPersonas(req, res) {
  if (!ensureDemoOrDevMode(req, res)) return;

  return res.status(200).json({
    count: MOCK_PERSONAS.length,
    personas: MOCK_PERSONAS,
  });
}

function handleSwitchPersona(req, res) {
  if (!ensureDemoOrDevMode(req, res)) return;

  const body = req.body || {};
  const requestedId = body.personaId || body.persona_id;
  const persona = getPersonaById(requestedId);
  const resolvedId = PERSONA_USER_IDS[persona.id] || 2;

  const session = createSession({
    token: persona.token,
    user: {
      id: resolvedId,
      user_id: resolvedId,
      uid: `mock-${persona.id}-001`,
      username: persona.id,
      first_name: persona.name.split(' ')[0],
      last_name: persona.name.split(' ').slice(1).join(' ') || '',
      email: persona.email,
      role: persona.role,
      user_type: persona.user_type,
      is_superuser: persona.is_superuser,
      is_staff: persona.is_staff,
      is_active: true,
      organization: persona.organization,
      branch: persona.branch,
      token: persona.token,
    },
  });

  return res.status(200).json({
    success: true,
    message: `Switched to persona: ${persona.title}`,
    persona,
    session,
  });
}

module.exports = {
  handleCreateSession,
  handleGetSession,
  handleLogout,
  handleGetConfig,
  handleGetPersonas,
  handleSwitchPersona,
};
