/**
 * Development-Only Mock Preview Authentication Bootstrap & Multi-Persona Switcher
 * Enables instant developer preview of all 48 frontend screens across roles and domain contexts
 * Strictly active ONLY when __DEV__ is true and EXPO_PUBLIC_MOCK_AUTH === "true".
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { clearOfflineCache, setOfflineCacheScope } from '@/api/offlineCache';
import {
  getConfiguredDemoApiUrl,
  isDemoOrMockAuthEnabled,
} from '@/api/appConfig';

const PERSONA_USER_IDS: Record<string, number> = {
  admin: 1,
  branch_admin: 10,
  student: 11,
  teacher: 12,
  parent: 14,
  accountant: 15,
  org_b_admin: 16,
};

export const MOCK_PREVIEW_TOKEN = 'mock-preview-token-admin-2026';

export interface MockPersonaConfig {
  id: string;
  name: string;
  title: string;
  badge: string;
  role: string;
  userType: 'admin' | 'branch_admin' | 'teacher' | 'student' | 'parent' | 'accountant';
  email: string;
  token: string;
  defaultLandingRoute?: string;
  accessibleSummary?: string;
  organization: {
    id: number;
    name: string;
    domain: string;
  };
  branch: {
    id: number;
    name: string;
  };
  is_superuser: boolean;
  is_staff: boolean;
  permissions: {
    canViewAllBranches: boolean;
    canManageUsers: boolean;
    canManageFinance: boolean;
    canManageAcademics: boolean;
    canViewOwnOnly: boolean;
  };
}

export const MOCK_PERSONAS: MockPersonaConfig[] = [
  {
    id: 'admin',
    name: 'Alexander Hamilton',
    title: 'Super Administrator',
    badge: '👑 Super Admin',
    role: 'Admin',
    userType: 'admin',
    email: 'admin@visionariesai.com',
    token: 'mock-token-admin-Hamilton-2026',
    defaultLandingRoute: '/',
    accessibleSummary: 'Full system superuser access across all modules and branches.',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'visionariesai.com',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: true,
    is_staff: true,
    permissions: {
      canViewAllBranches: true,
      canManageUsers: true,
      canManageFinance: true,
      canManageAcademics: true,
      canViewOwnOnly: false,
    },
  },
  {
    id: 'branch_admin',
    name: 'Marcus Vance',
    title: 'Branch 1 Administrator',
    badge: '🏢 Branch Admin',
    role: 'Branch Admin',
    userType: 'branch_admin',
    email: 'marcus.v@branch1.school.local',
    token: 'mock-token-branchadmin-Vance-2026',
    defaultLandingRoute: '/',
    accessibleSummary: 'Branch 1 administration, timetables, and local branch reports.',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'branch1.school.local',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: false,
    is_staff: true,
    permissions: {
      canViewAllBranches: false,
      canManageUsers: true,
      canManageFinance: false,
      canManageAcademics: true,
      canViewOwnOnly: false,
    },
  },
  {
    id: 'teacher',
    name: 'Priya Sharma',
    title: 'Senior Mathematics Teacher',
    badge: '🧑‍🏫 Teacher',
    role: 'Teacher',
    userType: 'teacher',
    email: 'priya.s@visionariesai.com',
    token: 'mock-token-teacher-Sharma-2026',
    defaultLandingRoute: '/academics/staff-timetable',
    accessibleSummary: 'Class schedule, attendance marking, homework, and term grading.',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'visionariesai.com',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: false,
    is_staff: true,
    permissions: {
      canViewAllBranches: false,
      canManageUsers: false,
      canManageFinance: false,
      canManageAcademics: true,
      canViewOwnOnly: true,
    },
  },
  {
    id: 'student',
    name: 'Rohan Verma',
    title: 'High School Student (Sec A)',
    badge: '🎓 Student',
    role: 'Student',
    userType: 'student',
    email: 'rohan.v@student.visionariesai.com',
    token: 'mock-token-student-Verma-2026',
    defaultLandingRoute: '/academics/class-timetable',
    accessibleSummary: 'Class timetable, submitted tasks, student wallet, and rewards.',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'student.visionariesai.com',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: false,
    is_staff: false,
    permissions: {
      canViewAllBranches: false,
      canManageUsers: false,
      canManageFinance: false,
      canManageAcademics: false,
      canViewOwnOnly: true,
    },
  },
  {
    id: 'parent',
    name: 'Sunita Verma',
    title: 'Parent of Rohan Verma',
    badge: '👨‍👩‍👧 Parent',
    role: 'Parent',
    userType: 'parent',
    email: 'sunita.verma@parents.local',
    token: 'mock-token-parent-Verma-2026',
    defaultLandingRoute: '/finance/student-fee-list',
    accessibleSummary: 'Ward fee dues, payment history, attendance, and school calendar.',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'parents.local',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: false,
    is_staff: false,
    permissions: {
      canViewAllBranches: false,
      canManageUsers: false,
      canManageFinance: false,
      canManageAcademics: false,
      canViewOwnOnly: true,
    },
  },
  {
    id: 'accountant',
    name: 'Deepak Mehta',
    title: 'School Chief Accountant',
    badge: '💼 Accountant',
    role: 'Accountant',
    userType: 'accountant',
    email: 'deepak.m@finance.visionariesai.com',
    token: 'mock-token-accountant-Mehta-2026',
    defaultLandingRoute: '/finance/expenses-dashboard',
    accessibleSummary: 'Income, expenditure analytics, fee summaries, and payroll templates.',
    organization: {
      id: 1,
      name: 'VisionariesAI Demo School',
      domain: 'finance.visionariesai.com',
    },
    branch: {
      id: 1,
      name: 'Main Campus (Central)',
    },
    is_superuser: false,
    is_staff: true,
    permissions: {
      canViewAllBranches: true,
      canManageUsers: false,
      canManageFinance: true,
      canManageAcademics: false,
      canViewOwnOnly: false,
    },
  },
  {
    id: 'org_b_admin',
    name: 'Eleanor Cross',
    title: 'Organization B Administrator',
    badge: '🌐 Org B Admin',
    role: 'Org B Admin',
    userType: 'admin',
    email: 'admin@school-b.org',
    token: 'mock-token-orgB-Cross-2026',
    defaultLandingRoute: '/',
    accessibleSummary: 'Isolated Organization B tenant management and campus administration.',
    organization: {
      id: 2,
      name: 'Horizon Academy (Org B)',
      domain: 'school-b.org',
    },
    branch: {
      id: 99,
      name: 'North Campus B',
    },
    is_superuser: false,
    is_staff: true,
    permissions: {
      canViewAllBranches: false,
      canManageUsers: true,
      canManageFinance: true,
      canManageAcademics: true,
      canViewOwnOnly: false,
    },
  },
];

export const MOCK_ADMIN_USER = {
  id: 1,
  user_id: 1,
  uid: 'mock-admin-001',
  username: 'demo-admin',
  first_name: 'Alexander',
  last_name: 'Hamilton',
  email: 'admin@visionariesai.com',
  role: 'Admin',
  user_type: 'admin',
  is_superuser: true,
  is_staff: true,
  is_active: true,
  phone: '+91 98765 43210',
  organization: {
    id: 1,
    name: 'VisionariesAI Demo School',
    domain: 'visionariesai.com',
  },
  group: {
    id: 1,
    name: 'Admin',
  },
  branch: {
    id: 1,
    name: 'Main Campus (Central)',
  },
  token: MOCK_PREVIEW_TOKEN,
};

export type MockPreviewMode = 'auto' | 'selector';

/**
 * Check if Mock Preview or Public Demo Mode is actively enabled.
 * Active ONLY for local development preview or explicit hosted demo opt-in.
 */
export function isMockPreviewEnabled(): boolean {
  return isDemoOrMockAuthEnabled();
}

/**
 * Get active preview mode ('auto' or 'selector')
 * Default is 'selector' to show the role-based demo selection on login screen
 */
export function getMockPreviewMode(): MockPreviewMode {
  if (process.env.EXPO_PUBLIC_MOCK_PREVIEW_MODE === 'auto') {
    return 'auto';
  }
  return 'selector';
}

/**
 * Resolve the mock/demo backend URL depending on environment and client platform
 */
export function resolveMockBackendUrl(): string {
  const configuredUrl = getConfiguredDemoApiUrl();
  if (configuredUrl) {
    return configuredUrl;
  }

  if (!__DEV__) {
    return '';
  }

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location && window.location.hostname) {
      return `http://${window.location.hostname}:8000`;
    }
    return 'http://localhost:8000';
  }

  const hostUri = Constants.expoConfig?.hostUri;
  const devServerIp = hostUri ? hostUri.split(':')[0] : null;

  if (Platform.OS === 'android') {
    if (devServerIp && devServerIp !== 'localhost' && devServerIp !== '127.0.0.1' && !devServerIp.startsWith('10.0.2.')) {
      return `http://${devServerIp}:8000`;
    }
    return 'http://10.0.2.2:8000';
  }

  if (Platform.OS === 'ios') {
    if (devServerIp && devServerIp !== 'localhost' && devServerIp !== '127.0.0.1') {
      return `http://${devServerIp}:8000`;
    }
    return 'http://localhost:8000';
  }

  return 'http://localhost:8000';
}

/**
 * Automatically bootstrap mock session in AsyncStorage
 */
export async function initMockPreviewAuth(forceReset = false, personaId?: string): Promise<boolean> {
  if (!isMockPreviewEnabled()) {
    return false;
  }

  try {
    const targetBaseUrl = resolveMockBackendUrl();
    const existingToken = await AsyncStorage.getItem('auth_token');
    const existingBaseUrl = await AsyncStorage.getItem('base_url');
    const existingUser = await AsyncStorage.getItem('user_data');

    // If no explicit reset and no personaId requested:
    if (!forceReset && !personaId) {
      if (existingToken && existingBaseUrl === targetBaseUrl && existingUser) {
        console.log(`[MockPreview] ⚡ Active mock session retained at ${targetBaseUrl}`);
        return true;
      }
      // If mode is 'selector' and no session exists, wait for role selection on login screen
      if (getMockPreviewMode() === 'selector') {
        console.log(`[MockPreview] 📋 Selector mode active: waiting for role selection on login screen`);
        return false;
      }
    }

    const persona = MOCK_PERSONAS.find((p) => p.id === personaId) || MOCK_PERSONAS[0];
    const resolvedUserId = PERSONA_USER_IDS[persona.id] || 2;

    const targetUser = {
      id: resolvedUserId,
      user_id: resolvedUserId,
      uid: `mock-${persona.id}-001`,
      username: persona.id,
      first_name: persona.name.split(' ')[0],
      last_name: persona.name.split(' ').slice(1).join(' ') || '',
      email: persona.email,
      role: persona.role,
      user_type: persona.userType,
      is_superuser: persona.is_superuser,
      is_staff: persona.is_staff,
      is_active: true,
      phone: '+91 98765 43210',
      organization: persona.organization,
      group: { id: 1, name: persona.role },
      branch: persona.branch,
      token: persona.token,
    };

    console.log(`[MockPreview] 🚀 Initializing mock session for ${persona.name} (${persona.title}) at ${targetBaseUrl}`);

    setOfflineCacheScope(resolvedUserId, persona.organization.id);
    await AsyncStorage.multiSet([
      ['auth_token', persona.token],
      ['base_url', targetBaseUrl],
      ['user_data', JSON.stringify(targetUser)],
      ['hasSeenOnboarding', 'true'],
      ['global_selected_branch', persona.branch.id.toString()],
      ['mock_persona_id', persona.id],
    ]);

    return true;
  } catch (error) {
    console.error('[MockPreview] Error initializing mock preview session:', error);
    return false;
  }
}

/**
 * Switch persona cleanly without residual state
 */
export async function switchMockPersona(personaId: string): Promise<boolean> {
  if (!isMockPreviewEnabled()) return false;
  try {
    const targetBaseUrl = resolveMockBackendUrl();
    await fetch(`${targetBaseUrl}/api/mock-auth/switch-persona/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ persona_id: personaId }),
    });
  } catch (e) {
    // Non-blocking
  }
  await clearOfflineCache();
  await AsyncStorage.multiRemove([
    'auth_token',
    'user_data',
    'global_selected_branch',
    'global_selected_academic_year',
    'mock_persona_id',
  ]);
  return await initMockPreviewAuth(true, personaId);
}

/**
 * Clear mock preview session and return to Login Screen Demo Role Selector
 */
export async function returnToDemoRoleSelector(): Promise<void> {
  if (!isMockPreviewEnabled()) return;
  await clearOfflineCache();
  setOfflineCacheScope(null, null);
  await AsyncStorage.multiRemove([
    'auth_token',
    'user_data',
    'global_selected_branch',
    'global_selected_academic_year',
    'mock_persona_id',
  ]);
}

/**
 * Clear and reinitialize mock preview session
 */
export async function resetMockPreviewAuth(): Promise<void> {
  if (!isMockPreviewEnabled()) return;
  await AsyncStorage.multiRemove(['auth_token', 'user_data', 'base_url', 'mock_persona_id']);
  await initMockPreviewAuth(true);
}
