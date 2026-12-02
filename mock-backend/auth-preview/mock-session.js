/**
 * Mock Session State Manager
 */

const { mockAdminUser } = require('./mock-user');
const { mockModulePermissions } = require('./mock-permissions');
const { previewConfig } = require('./preview-config');

let currentSession = null;

function createSession(overrides = {}) {
  const token = overrides.token || previewConfig.defaultToken;
  const user = {
    ...mockAdminUser,
    ...(overrides.user || {}),
  };

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours

  currentSession = {
    token,
    user,
    organization: user.organization,
    roles: mockModulePermissions.roles,
    permissions: mockModulePermissions.modules,
    metadata: {
      mode: 'MOCK_PREVIEW',
      environment: process.env.NODE_ENV || 'development',
      authenticated_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      base_url: overrides.baseUrl || previewConfig.urls.web,
    },
    // Compat properties for DRF and frontend clients
    user_id: user.id,
    email: user.email,
    username: user.username,
    is_superuser: user.is_superuser,
    is_staff: user.is_staff,
    is_active: user.is_active,
  };

  return currentSession;
}

function getSession() {
  if (!currentSession) {
    // Return default initialized session for preview mode
    return createSession();
  }
  return currentSession;
}

function invalidateSession() {
  currentSession = null;
  return true;
}

function isSessionValid(token) {
  if (!token) return false;
  const cleanToken = token.replace('Token ', '').trim();
  // Valid if matches session token or default token or any mock-* admin token
  return (
    cleanToken === previewConfig.defaultToken ||
    cleanToken.startsWith('mock-token-') ||
    cleanToken.startsWith('mock-preview-') ||
    (currentSession && currentSession.token === cleanToken)
  );
}

module.exports = {
  createSession,
  getSession,
  invalidateSession,
  isSessionValid,
};
