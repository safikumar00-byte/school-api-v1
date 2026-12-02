/**
 * Mock Auth Controller
 * Handles /api/mock-auth/ session initialization, inspection, invalidation, and persona switching
 */

const { createSession, getSession, invalidateSession } = require('./mock-session');
const { previewConfig, getPrimaryLanIp } = require('./preview-config');
const { MOCK_PERSONAS, getPersonaById } = require('./mock-personas');

// Security check: Never expose mock auth endpoints in production
function ensureDevMode(req, res) {
  if (process.env.NODE_ENV === 'production') {
    res.status(403).json({
      error: 'Forbidden',
      detail: 'Mock authentication endpoints are strictly restricted to local development.',
    });
    return false;
  }
  return true;
}

function handleCreateSession(req, res) {
  if (!ensureDevMode(req, res)) return;

  const session = createSession(req.body || {});
  return res.status(200).json(session);
}

function handleGetSession(req, res) {
  if (!ensureDevMode(req, res)) return;

  const session = getSession();
  if (!session) {
    return res.status(401).json({
      detail: 'No active mock preview session found.',
    });
  }
  return res.status(200).json(session);
}

function handleLogout(req, res) {
  if (!ensureDevMode(req, res)) return;

  invalidateSession();
  return res.status(200).json({
    detail: 'Mock preview session invalidated successfully.',
    is_authenticated: false,
  });
}

function handleGetConfig(req, res) {
  if (!ensureDevMode(req, res)) return;

  return res.status(200).json({
    ...previewConfig,
    activeLanIp: getPrimaryLanIp(),
  });
}

function handleGetPersonas(req, res) {
  if (!ensureDevMode(req, res)) return;

  return res.status(200).json({
    count: MOCK_PERSONAS.length,
    personas: MOCK_PERSONAS,
  });
}

function handleSwitchPersona(req, res) {
  if (!ensureDevMode(req, res)) return;

  const { personaId } = req.body || {};
  const persona = getPersonaById(personaId);

  const session = createSession({
    token: persona.token,
    user: {
      id: persona.id === 'admin' ? 1 : 2,
      user_id: persona.id === 'admin' ? 1 : 2,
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
