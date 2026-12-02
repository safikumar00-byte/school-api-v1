/**
 * Predefined Mock Administrator Profile
 * Adapted to exact TypeScript interfaces and structures across the frontend
 */

const mockAdminUser = {
  id: 1,
  user_id: 1,
  uid: 'mock-admin-001',
  username: 'demo-admin',
  first_name: 'Demo',
  last_name: 'Administrator',
  email: 'admin@mock.local',
  role: 'Admin',
  user_type: 'admin',
  is_superuser: true,
  is_staff: true,
  is_active: true,
  phone: '+91 98765 43210',
  organization: {
    id: 1,
    name: 'VisionariesAI Demo School',
    domain: 'mock.local',
  },
  group: {
    id: 1,
    name: 'Admin',
  },
  branch: {
    id: 1,
    name: 'Main Campus (Central)',
  },
  token: 'mock-preview-token-admin-2026',
  created: '2026-01-01T00:00:00Z',
  date_joined: '2026-01-01T00:00:00Z',
  last_login: new Date().toISOString(),
};

module.exports = {
  mockAdminUser,
};
